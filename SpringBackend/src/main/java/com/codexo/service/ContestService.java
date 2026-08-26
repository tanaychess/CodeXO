package com.codexo.service;

import com.codexo.dto.ContestDto;
import com.codexo.entity.Contest;
import com.codexo.entity.ContestProblem;
import com.codexo.entity.Problem;
import com.codexo.entity.Submission;
import com.codexo.entity.User;
import com.codexo.enums.Language;
import com.codexo.enums.Role;
import com.codexo.enums.SubmissionStatus;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.ContestRepository;
import com.codexo.repository.ProblemRepository;
import com.codexo.repository.SubmissionRepository;
import com.codexo.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
public class ContestService {

    private static final Logger log = LoggerFactory.getLogger(ContestService.class);

    private final ContestRepository contestRepository;
    private final UserRepository userRepository;
    private final ProblemRepository problemRepository;
    private final SubmissionRepository submissionRepository;
    private final JavaMailSender mailSender;
    private final TransactionTemplate transactionTemplate;

    @Value("${spring.mail.username:noreply@codexo.com}")
    private String mailFrom;

    public ContestService(ContestRepository contestRepository, UserRepository userRepository, 
                          ProblemRepository problemRepository, SubmissionRepository submissionRepository, 
                          JavaMailSender mailSender, TransactionTemplate transactionTemplate) {
        this.contestRepository = contestRepository;
        this.userRepository = userRepository;
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
        this.mailSender = mailSender;
        this.transactionTemplate = transactionTemplate;
    }

    @Transactional
    public ContestDto.Response createContest(ContestDto.CreateRequest request, String currentUserEmail) {
        User host = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        if (host.getRole() != Role.ADMIN && !host.isHostVerified()) {
            throw new IllegalStateException("Only verified hosts or admins can create contests.");
        }

        LocalDateTime start = parseDateTime(request.getStartTime());
        LocalDateTime end = parseDateTime(request.getEndTime());

        if (!end.isAfter(start)) {
            throw new IllegalArgumentException("Contest end time must be strictly after the start time.");
        }

        List<Problem> libraryProblems = new ArrayList<>();
        if (request.getSelectedProblemIds() != null && !request.getSelectedProblemIds().isEmpty()) {
            libraryProblems = problemRepository.findAllById(request.getSelectedProblemIds());
        }

        List<Contest.InvitedCandidate> invitedCandidates = new ArrayList<>();
        if (request.isPrivate() && request.getInvitedEmailsList() != null) {
            for (String email : request.getInvitedEmailsList()) {
                invitedCandidates.add(Contest.InvitedCandidate.builder()
                        .email(email)
                        .invitedAt(LocalDateTime.now())
                        .emailStatus("PENDING")
                        .contestPassword(UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                        .build());
            }
        }

        Contest contest = Contest.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .startTime(start)
                .endTime(end)
                .durationMinutes(request.getDurationMinutes())
                .isPrivate(request.isPrivate())
                .host(host)
                .libraryProblems(libraryProblems)
                .invitedCandidates(invitedCandidates)
                .shareCode(UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .version(0L)
                .build();

        buildCustomProblems(request, contest);

        Contest saved = contestRepository.save(contest);

        if (saved.isPrivate() && !saved.getInvitedCandidates().isEmpty()) {
            sendInvitesAsync(saved.getId(), saved.getTitle(), saved.getDescription(), saved.getDurationMinutes(), saved.getStartTime(), saved.getInvitedCandidates());
        }

        return mapToResponse(saved, host.getId());
    }

    @Transactional
    public ContestDto.Response updateContest(Long contestId, ContestDto.CreateRequest request, String currentUserEmail) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));

        User host = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        if (host.getRole() != Role.ADMIN && !host.isHostVerified()) {
            throw new IllegalStateException("Only verified hosts or admins can update contests.");
        }

        if (!contest.getHost().getId().equals(host.getId()) && host.getRole() != Role.ADMIN) {
            throw new IllegalStateException("Only the host or an Admin can edit this contest.");
        }

        LocalDateTime start = parseDateTime(request.getStartTime());
        LocalDateTime end = parseDateTime(request.getEndTime());
        if (!end.isAfter(start)) {
            throw new IllegalArgumentException("Contest end time must be strictly after the start time.");
        }

        List<Problem> libraryProblems = new ArrayList<>();
        if (request.getSelectedProblemIds() != null && !request.getSelectedProblemIds().isEmpty()) {
            libraryProblems = problemRepository.findAllById(request.getSelectedProblemIds());
        }

        List<Contest.InvitedCandidate> newInvitedCandidates = new ArrayList<>(contest.getInvitedCandidates());
        List<Contest.InvitedCandidate> newlyAddedCandidates = new ArrayList<>();
        
        if (request.isPrivate() && request.getInvitedEmailsList() != null) {
            Set<String> existingEmails = newInvitedCandidates.stream()
                    .map(Contest.InvitedCandidate::getEmail).collect(Collectors.toSet());
            
            for (String email : request.getInvitedEmailsList()) {
                if (!existingEmails.contains(email)) {
                    Contest.InvitedCandidate newCandidate = Contest.InvitedCandidate.builder()
                            .email(email)
                            .invitedAt(LocalDateTime.now())
                            .emailStatus("PENDING")
                            .contestPassword(UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                            .build();
                    newInvitedCandidates.add(newCandidate);
                    newlyAddedCandidates.add(newCandidate);
                }
            }
        }

        contest.setTitle(request.getTitle());
        contest.setDescription(request.getDescription());
        contest.setStartTime(start);
        contest.setEndTime(end);
        contest.setDurationMinutes(request.getDurationMinutes());
        contest.setPrivate(request.isPrivate());
        contest.setLibraryProblems(libraryProblems);
        contest.setInvitedCandidates(newInvitedCandidates);

        if (request.getCustomProblems() != null) {
            contest.getContestProblems().clear();
            buildCustomProblems(request, contest);
        }

        Contest updated = contestRepository.save(contest);
        
        if (updated.isPrivate() && !newlyAddedCandidates.isEmpty()) {
            sendInvitesAsync(updated.getId(), updated.getTitle(), updated.getDescription(), updated.getDurationMinutes(), updated.getStartTime(), newlyAddedCandidates);
        }
        
        return mapToResponse(updated, host.getId());
    }

    @Transactional(readOnly = true)
    public List<ContestDto.Response> getAllContestsForUser(String currentUserEmail) {
        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
        return contestRepository.findAllAccessibleContests(user.getId(), user.getEmail())
                .stream().map(c -> mapToResponse(c, user.getId()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ContestDto.Response getContestById(Long contestId, String currentUserEmail) {
        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
                
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found with ID: " + contestId));

        if (contest.isPrivate()) {
            boolean isHost = contest.getHost().getId().equals(user.getId()) || user.getRole() == Role.ADMIN;
            boolean isInvited = contest.getInvitedCandidates().stream()
                    .anyMatch(ic -> ic.getEmail().equalsIgnoreCase(user.getEmail()));
            if (!isHost && !isInvited) {
                throw new IllegalStateException("You do not have access to this private contest.");
            }
        }

        return mapToResponse(contest, user.getId());
    }

    @Transactional(readOnly = true)
    public List<ContestDto.LeaderboardEntry> getContestLeaderboard(Long contestId, String currentUserEmail) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));
        
        User user = userRepository.findByEmail(currentUserEmail).orElse(null);
        
        boolean isHost = false;
        if (user != null) {
            isHost = contest.getHost().getId().equals(user.getId()) || user.getRole() == Role.ADMIN;
            boolean isInvited = contest.getInvitedCandidates().stream().anyMatch(ic -> ic.getEmail().equalsIgnoreCase(user.getEmail()));
            if (contest.isPrivate() && !isHost && !isInvited) {
                throw new IllegalStateException("You do not have access to this private leaderboard.");
            }
        }

        List<Contest.ParticipantState> participants = new ArrayList<>(contest.getParticipants());
        participants.sort((a, b) -> Integer.compare(b.getScore(), a.getScore()));

        List<ContestDto.LeaderboardEntry> entries = new ArrayList<>();
        for (int i = 0; i < participants.size(); i++) {
            Contest.ParticipantState p = participants.get(i);
            
            List<Submission> subs = submissionRepository.findByContestIdAndUser_Id(contestId, p.getUserId());
            
            long problemsSolved = subs.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .map(s -> s.getProblem() != null ? String.valueOf(s.getProblem().getId()) : s.getCustomProblemId())
                .distinct().count();
                
            double avgExecutionTime = subs.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .mapToDouble(Submission::getExecutionTime)
                .average().orElse(0.0);
                
            double avgMemoryUsed = subs.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .mapToDouble(Submission::getMemoryUsed)
                .average().orElse(0.0);
            
            entries.add(ContestDto.LeaderboardEntry.builder()
                    .userId(p.getUserId())
                    .username(p.getUsername())
                    .score(p.getScore())
                    .warningStrikes(isHost ? p.getWarningStrikes() : 0)
                    .autoSubmitted(isHost && p.isAutoSubmitted())
                    .rank(i + 1)
                    .problemsSolved((int) problemsSolved)
                    .avgExecutionTime(avgExecutionTime)
                    .avgMemoryUsed(avgMemoryUsed)
                    .build());
        }
        return entries;
    }

    @Transactional
    public boolean joinLobby(Long contestId, String password, String currentUserEmail) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));
        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(contest.getStartTime().minusMinutes(15))) {
            throw new IllegalStateException("Lobby opens 15 minutes before the contest start time.");
        }
        if (now.isAfter(contest.getEndTime())) {
            throw new IllegalStateException("Contest has ended.");
        }

        if (contest.isPrivate()) {
            boolean isHostOrAdmin = contest.getHost().getId().equals(user.getId()) || user.getRole() == Role.ADMIN;
            
            if (!isHostOrAdmin) {
                Optional<Contest.InvitedCandidate> invite = contest.getInvitedCandidates().stream()
                        .filter(ic -> ic.getEmail().equalsIgnoreCase(user.getEmail()))
                        .findFirst();

                if (invite.isEmpty()) {
                    throw new IllegalStateException("You are not invited to this private contest.");
                }
                
                if (password == null || !password.trim().equalsIgnoreCase(invite.get().getContestPassword())) {
                    throw new IllegalArgumentException("Invalid contest password. Check your email for the code.");
                }
            }
        }

        Optional<Contest.ParticipantState> existingParticipant = contest.getParticipants().stream()
                .filter(p -> p.getUserId().equals(user.getId()))
                .findFirst();

        if (existingParticipant.isPresent()) {
            Contest.ParticipantState p = existingParticipant.get();
            if (p.isCompleted()) {
                throw new IllegalStateException("You have already completed this contest and cannot re-enter.");
            }
            if (p.getStartedAt() != null && contest.getDurationMinutes() != null && contest.getDurationMinutes() > 0) {
                if (now.isAfter(p.getStartedAt().plusMinutes(contest.getDurationMinutes()))) {
                    p.setCompleted(true); 
                    contestRepository.save(contest);
                    throw new IllegalStateException("Your duration window for this contest has expired.");
                }
            }
        } else {
            contest.getParticipants().add(Contest.ParticipantState.builder()
                    .userId(user.getId())
                    .userEmail(user.getEmail())
                    .username(user.getUsername())
                    .joinedAt(now)
                    .startedAt(now) 
                    .warningStrikes(0)
                    .completed(false)
                    .build());
            contestRepository.save(contest);
        }
        return true;
    }

    @Transactional
    public void markContestAsCompleted(Long contestId, String currentUserEmail) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));
        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
                
        Contest.ParticipantState participant = contest.getParticipants().stream()
                .filter(p -> p.getUserId().equals(user.getId()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("User has not joined this contest"));

        participant.setCompleted(true);
        contestRepository.save(contest);
    }

    @Transactional
    public ContestDto.WarningResponse recordFullscreenWarning(Long contestId, String currentUserEmail) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));

        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Contest.ParticipantState participant = contest.getParticipants().stream()
                .filter(p -> p.getUserId().equals(user.getId()))
                .findFirst()
                .orElseGet(() -> {
                    Contest.ParticipantState newP = Contest.ParticipantState.builder()
                            .userId(user.getId())
                            .userEmail(user.getEmail())
                            .username(user.getUsername())
                            .joinedAt(LocalDateTime.now())
                            .startedAt(LocalDateTime.now())
                            .warningStrikes(0)
                            .completed(false)
                            .build();
                    contest.getParticipants().add(newP);
                    return newP;
                });

        int updatedStrikes = participant.getWarningStrikes() + 1;
        participant.setWarningStrikes(updatedStrikes);

        boolean disqualified = false;
        if (updatedStrikes >= 5) {
            participant.setAutoSubmitted(true);
            participant.setCompleted(true);
            disqualified = true;
        }

        contestRepository.save(contest);

        return ContestDto.WarningResponse.builder()
                .strikesCount(updatedStrikes)
                .disqualified(disqualified)
                .message(disqualified ? "Maximum warnings reached! Auto-submitting and exiting contest." : "Warning " + updatedStrikes + "/5: Please maintain full screen mode.")
                .build();
    }

    @Transactional
    public void deleteContest(Long contestId, String currentUserEmail) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));
        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
                
        if (!contest.getHost().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new IllegalStateException("Only the host or an Admin can delete this contest.");
        }
        contestRepository.deleteById(contestId);
    }

    @Transactional(readOnly = true)
    public int resendInvites(Long contestId, String currentUserEmail) {
        Contest contest = contestRepository.findById(contestId)
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));
                
        User user = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
                
        if (!contest.getHost().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new IllegalStateException("Only the host or an Admin can send invites.");
        }
        
        if (!contest.isPrivate() || contest.getInvitedCandidates().isEmpty()) {
            return 0;
        }
        
        List<Contest.InvitedCandidate> targetCandidates = contest.getInvitedCandidates().stream()
                .filter(ic -> !"SENT".equals(ic.getEmailStatus()))
                .collect(Collectors.toList());
                
        if (targetCandidates.isEmpty()) {
            return 0;
        }
        
        sendInvitesAsync(contest.getId(), contest.getTitle(), contest.getDescription(), contest.getDurationMinutes(), contest.getStartTime(), targetCandidates);
        return targetCandidates.size();
    }

    private void sendInvitesAsync(Long contestId, String title, String description, Integer durationMinutes, LocalDateTime startTime, List<Contest.InvitedCandidate> targetCandidates) {
        CompletableFuture.runAsync(() -> {
            Map<String, String> emailStatuses = new HashMap<>();
            
            for (Contest.InvitedCandidate candidate : targetCandidates) {
                String email = candidate.getEmail();
                String password = candidate.getContestPassword();
                
                try {
                    SimpleMailMessage msg = new SimpleMailMessage();
                    msg.setFrom(mailFrom); 
                    msg.setTo(email);
                    msg.setSubject("Invitation to CodeXO Contest: " + title);
                    
                    String durationTxt = durationMinutes != null ? durationMinutes + " minutes" : "No time limit";
                    msg.setText("You have been invited to participate in the contest: " + title + 
                                "\n\n" + description + 
                                "\nDuration: " + durationTxt + 
                                "\nStarts: " + startTime.toString() + 
                                "\n\nYour Unique Private Contest Password: " + password + 
                                "\n\nPlease login to CodeXO to participate.");
                    
                    mailSender.send(msg);
                    emailStatuses.put(email, "SENT");
                    log.info("Successfully sent invite email to {}", email);
                } catch (Exception e) {
                    log.error("Failed to send email to {}. Reason: {}", email, e.getMessage());
                    emailStatuses.put(email, "FAILED");
                }
            }
            
            try {
                Thread.sleep(500);
                transactionTemplate.execute(status -> {
                    contestRepository.findById(contestId).ifPresent(contest -> {
                        boolean updated = false;
                        for (Contest.InvitedCandidate ic : contest.getInvitedCandidates()) {
                            if (emailStatuses.containsKey(ic.getEmail())) {
                                ic.setEmailStatus(emailStatuses.get(ic.getEmail()));
                                ic.setLastAttemptAt(LocalDateTime.now());
                                updated = true;
                            }
                        }
                        if (updated) {
                            contestRepository.save(contest);
                        }
                    });
                    return null;
                });
            } catch (Exception e) {
                log.error("Failed to update email delivery statuses in DB for contest {}", contestId, e);
            }
        });
    }

    private void buildCustomProblems(ContestDto.CreateRequest request, Contest contest) {
        if (request.getCustomProblems() == null) return;
        for (ContestDto.CustomProblemDto cpDto : request.getCustomProblems()) {
            List<ContestProblem.ContestTestCase> testCases = new ArrayList<>();
            if (cpDto.getTestCases() != null) {
                for (ContestDto.TestCaseDto tcDto : cpDto.getTestCases()) {
                    testCases.add(ContestProblem.ContestTestCase.builder()
                            .input(tcDto.getInput())
                            .expectedOutput(tcDto.getExpectedOutput())
                            .hidden(tcDto.isHidden())
                            .build());
                }
            }

            List<Language> allowedLangs = cpDto.getAllowedLanguages() != null ?
                    cpDto.getAllowedLanguages().stream().map(Language::valueOf).collect(Collectors.toList()) :
                    Arrays.asList(Language.JAVA, Language.PYTHON, Language.CPP, Language.JAVASCRIPT);

            ContestProblem contestProblem = ContestProblem.builder()
                    .customId("CUSTOM-" + UUID.randomUUID().toString().substring(0, 8))
                    .title(cpDto.getTitle())
                    .description(cpDto.getDescription())
                    .constraints(cpDto.getConstraints())
                    .starterCodeJava(cpDto.getStarterCodeJava())
                    .starterCodeCpp(cpDto.getStarterCodeCpp())
                    .starterCodePython(cpDto.getStarterCodePython())
                    .starterCodeJavaScript(cpDto.getStarterCodeJavaScript())
                    .difficulty(cpDto.getDifficulty())
                    .topic(cpDto.getTopic())
                    .totalPoints(cpDto.getTotalPoints() != null ? cpDto.getTotalPoints() : 10)
                    .allowedLanguages(allowedLangs)
                    .testCases(testCases)
                    .build();

            contest.addContestProblem(contestProblem);
        }
    }

    private ContestDto.Response mapToResponse(Contest c, Long currentUserId) {
        LocalDateTime now = LocalDateTime.now();
        String status = "UPCOMING";
        if (now.isAfter(c.getStartTime().minusMinutes(15)) && now.isBefore(c.getStartTime())) {
            status = "LOBBY";
        } else if (now.isAfter(c.getStartTime()) && now.isBefore(c.getEndTime())) {
            status = "LIVE";
        } else if (now.isAfter(c.getEndTime())) {
            status = "ENDED";
        }

        boolean hasAttempted = false;
        LocalDateTime userStartedAt = null;
        LocalDateTime userEndTime = c.getEndTime();
        Long remainingSeconds = null;

        if (currentUserId != null) {
            Optional<Contest.ParticipantState> participantOpt = c.getParticipants().stream()
                    .filter(p -> p.getUserId().equals(currentUserId))
                    .findFirst();

            if (participantOpt.isPresent()) {
                Contest.ParticipantState p = participantOpt.get();
                hasAttempted = p.isCompleted();
                userStartedAt = p.getStartedAt();

                if (userStartedAt != null && c.getDurationMinutes() != null && c.getDurationMinutes() > 0) {
                    LocalDateTime calculatedEnd = userStartedAt.plusMinutes(c.getDurationMinutes());
                    userEndTime = calculatedEnd.isBefore(c.getEndTime()) ? calculatedEnd : c.getEndTime();
                }

                if (!hasAttempted) {
                    long diff = Duration.between(now, userEndTime).getSeconds();
                    remainingSeconds = Math.max(0L, diff);
                } else {
                    remainingSeconds = 0L;
                }
            }
        }

        List<Long> pIds = c.getLibraryProblems().stream().map(Problem::getId).collect(Collectors.toList());

        List<ContestDto.CustomProblemDto> customProblemDtos = c.getContestProblems().stream().map(cp -> {
            List<ContestDto.TestCaseDto> tcDtos = cp.getTestCases().stream().map(tc ->
                    ContestDto.TestCaseDto.builder()
                            .input(tc.getInput())
                            .expectedOutput(tc.getExpectedOutput())
                            .hidden(tc.isHidden())
                            .build()
            ).collect(Collectors.toList());

            List<String> allowedLangs = cp.getAllowedLanguages() != null ?
                    cp.getAllowedLanguages().stream().map(Enum::name).collect(Collectors.toList()) :
                    Arrays.asList("JAVA", "PYTHON", "CPP", "JAVASCRIPT");

            return ContestDto.CustomProblemDto.builder()
                    .id(cp.getId()) 
                    .title(cp.getTitle())
                    .description(cp.getDescription())
                    .constraints(cp.getConstraints())
                    .starterCodeJava(cp.getStarterCodeJava())
                    .starterCodeCpp(cp.getStarterCodeCpp())
                    .starterCodePython(cp.getStarterCodePython())
                    .starterCodeJavaScript(cp.getStarterCodeJavaScript())
                    .difficulty(cp.getDifficulty())
                    .topic(cp.getTopic())
                    .totalPoints(cp.getTotalPoints() != null ? cp.getTotalPoints() : 10) 
                    .allowedLanguages(allowedLangs)
                    .testCases(tcDtos)
                    .build();
        }).collect(Collectors.toList());
        
        List<ContestDto.InviteDto> inviteDtos = c.getInvitedCandidates().stream()
            .map(ic -> ContestDto.InviteDto.builder()
                    .email(ic.getEmail())
                    .status(ic.getEmailStatus())
                    .lastAttemptAt(ic.getLastAttemptAt())
                    .build())
            .collect(Collectors.toList());

        List<String> mappedInvitedEmails = c.getInvitedCandidates().stream()
            .map(Contest.InvitedCandidate::getEmail).collect(Collectors.toList());

        return ContestDto.Response.builder()
                .id(c.getId())
                .title(c.getTitle())
                .description(c.getDescription())
                .startTime(c.getStartTime())
                .endTime(c.getEndTime())
                .durationMinutes(c.getDurationMinutes())
                .isPrivate(c.isPrivate())
                .hostUserId(c.getHost().getId())
                .hostUsername(c.getHost().getUsername())
                .problemIds(pIds)
                .customProblems(customProblemDtos)
                .invitedEmails(mappedInvitedEmails)
                .invitedCandidatesDetails(inviteDtos) 
                .totalParticipants(c.getParticipants().size())
                .status(status)
                .hasAttempted(hasAttempted)
                .userStartedAt(userStartedAt)
                .userEndTime(userEndTime)
                .remainingSeconds(remainingSeconds)
                .build();
    }

    private LocalDateTime parseDateTime(String dt) {
        if (dt == null || dt.isBlank()) throw new IllegalArgumentException("Date time cannot be blank");
        try {
            return LocalDateTime.parse(dt, DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        } catch (Exception e) {
            try {
                return LocalDateTime.parse(dt);
            } catch (Exception ex) {
                throw new IllegalArgumentException("Invalid date format. Please use ISO format.");
            }
        }
    }
}

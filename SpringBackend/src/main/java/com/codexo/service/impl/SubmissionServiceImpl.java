package com.codexo.service.impl;

import com.codexo.dto.SubmissionDto;
import com.codexo.entity.Contest;
import com.codexo.entity.ContestProblem;
import com.codexo.entity.Problem;
import com.codexo.entity.Submission;
import com.codexo.entity.User;
import com.codexo.enums.SubmissionStatus;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.ContestRepository;
import com.codexo.repository.ProblemRepository;
import com.codexo.repository.SubmissionRepository;
import com.codexo.repository.UserRepository;
import com.codexo.service.CodeExecutionService;
import com.codexo.service.SubmissionService;
import com.codexo.util.JudgeOutputComparator;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class SubmissionServiceImpl implements SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final ProblemRepository problemRepository;
    private final CodeExecutionService codeExecutionService;
    private final ContestRepository contestRepository;

    public SubmissionServiceImpl(
            SubmissionRepository submissionRepository,
            UserRepository userRepository,
            ProblemRepository problemRepository,
            CodeExecutionService codeExecutionService,
            ContestRepository contestRepository
    ) {
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.problemRepository = problemRepository;
        this.codeExecutionService = codeExecutionService;
        this.contestRepository = contestRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<SubmissionDto> getAllSubmissions() {
        return submissionRepository.findAll().stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<SubmissionDto> getSubmissionsByUserId(Long userId) {
        return submissionRepository.findByUserIdWithProblems(userId).stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<SubmissionDto> getSubmissionsByProblemId(Long problemId) {
        return submissionRepository.findByProblemId(problemId).stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public SubmissionDto getSubmissionById(Long id) {
        Submission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + id));
        return mapToDto(submission);
    }

    @Override
    @Transactional
    @SuppressWarnings("unchecked")
    public SubmissionDto createSubmission(SubmissionDto submissionDto) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new SecurityException("Unauthorized submission attempt.");
        }
        String currentPrincipalEmail = auth.getName();
        User user = userRepository.findByEmail(currentPrincipalEmail)
                .or(() -> userRepository.findByUsername(currentPrincipalEmail))
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user context not found"));

        double timeLimit = 5.0;
        double memoryLimit = 256.0;
        int totalMarks = 100;
        List<Map<String, Object>> systemTestCases = new ArrayList<>();
        Problem libraryProblem = null;
        String customProblemId = null;

        if (submissionDto.getContestId() != null && Boolean.TRUE.equals(submissionDto.getIsCustomProblem())) {
            Contest contest = contestRepository.findById(submissionDto.getContestId())
                .orElseThrow(() -> new ResourceNotFoundException("Contest not found"));
            
            String targetId = String.valueOf(submissionDto.getProblemId());
            ContestProblem cp = contest.getContestProblems().stream()
                    .filter(p -> p.getId().toString().equals(targetId) || p.getCustomId().equals(targetId))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Custom problem not found in contest"));

            totalMarks = cp.getTotalPoints() != null ? cp.getTotalPoints() : 10;
            customProblemId = cp.getCustomId();
            
            for (var tc : cp.getTestCases()) {
                Map<String, Object> map = new HashMap<>();
                map.put("input", tc.getInput());
                map.put("expectedOutput", tc.getExpectedOutput());
                map.put("hidden", tc.isHidden());
                systemTestCases.add(map);
            }
        } else if (submissionDto.getProblemId() != null) {
            Long pId = Long.parseLong(String.valueOf(submissionDto.getProblemId()));
            libraryProblem = problemRepository.findByIdWithTestCases(pId)
                    .orElseThrow(() -> new ResourceNotFoundException("Problem not found with id: " + pId));
            
            timeLimit = libraryProblem.getTimeLimit() != null ? libraryProblem.getTimeLimit() : 5.0;
            memoryLimit = libraryProblem.getMemoryLimit() != null ? libraryProblem.getMemoryLimit() : 256.0;

            for (var tc : libraryProblem.getTestCases()) {
                Map<String, Object> map = new HashMap<>();
                map.put("input", tc.getInput());
                map.put("expectedOutput", tc.getExpectedOutput());
                map.put("hidden", tc.isHidden());
                systemTestCases.add(map);
            }
        }

        if (systemTestCases.isEmpty()) {
            throw new IllegalStateException("Cannot evaluate submission: No test cases bound.");
        }

        String aggregatedInput = systemTestCases.stream()
                .map(tc -> tc.get("input") != null ? tc.get("input").toString().trim() : "")
                .collect(Collectors.joining("\n---case---\n"));

        String selectedLanguage = submissionDto.getLanguage().name().toLowerCase();
        Map<String, Object> executionResult = codeExecutionService.executeDynamic(
                submissionDto.getSourceCode(),
                selectedLanguage,
                aggregatedInput,
                timeLimit,
                memoryLimit
        );

        List<Map<String, Object>> engineCases = executionResult.get("testCases") instanceof List<?>
                ? (List<Map<String, Object>>) executionResult.get("testCases")
                : new ArrayList<>();

        List<Map<String, Object>> populatedCases = new ArrayList<>();
        String globalEngineStatus = executionResult.getOrDefault("status", "RUNTIME_ERROR").toString();
        SubmissionStatus finalStatus = mapEngineStatus(globalEngineStatus);

        boolean engineCompletedNormally = "SUCCESS".equals(globalEngineStatus) || "ACCEPTED".equals(globalEngineStatus);
        if (engineCompletedNormally) {
            finalStatus = SubmissionStatus.ACCEPTED;
        }

        int passedCases = 0; 

        for (int index = 0; index < systemTestCases.size(); index++) {
            var databaseCase = systemTestCases.get(index);
            Map<String, Object> currentCase = index < engineCases.size() ? new HashMap<>(engineCases.get(index)) : new HashMap<>();

            String expected = databaseCase.get("expectedOutput") != null ? databaseCase.get("expectedOutput").toString() : "";
            String actual = currentCase.get("output") != null ? currentCase.get("output").toString() : "";

            currentCase.put("index", index);
            currentCase.put("input", databaseCase.get("input"));
            
            boolean isHiddenCase = Boolean.TRUE.equals(databaseCase.get("hidden"));
            currentCase.put("expected", isHiddenCase ? "[HIDDEN]" : expected);
            currentCase.put("actual", isHiddenCase ? (isSuccessfulEngineStatus(currentCase.getOrDefault("status", "").toString()) ? "[PASSED]" : "[FAILED]") : actual);

            String engineCaseStatus = currentCase.getOrDefault("status", globalEngineStatus).toString();

            if (!isSuccessfulEngineStatus(engineCaseStatus)) {
                SubmissionStatus caseStatus = mapEngineStatus(engineCaseStatus);
                currentCase.put("status", caseStatus.name());

                if (finalStatus == SubmissionStatus.ACCEPTED) {
                    finalStatus = caseStatus;
                }
                populatedCases.add(currentCase);
                continue;
            }

            if (!JudgeOutputComparator.isMatch(expected, actual)) {
                currentCase.put("status", SubmissionStatus.WRONG_ANSWER.name());
                if (finalStatus == SubmissionStatus.ACCEPTED) {
                    finalStatus = SubmissionStatus.WRONG_ANSWER;
                }
            } else {
                currentCase.put("status", SubmissionStatus.ACCEPTED.name());
                passedCases++; 
            }
            populatedCases.add(currentCase);
        }

        if (submissionDto.getContestId() != null) {
            double marksPerCase = (double) totalMarks / systemTestCases.size();
            int scoreEarned = (int) Math.round(marksPerCase * passedCases);

            Contest contest = contestRepository.findById(submissionDto.getContestId()).orElse(null);
            if (contest != null) {
                contest.getParticipants().stream()
                        .filter(p -> p.getUserId().equals(user.getId()))
                        .findFirst()
                        .ifPresent(p -> p.setScore(p.getScore() + scoreEarned));
                contestRepository.save(contest);
            }
        }

        double executionTime = getDoubleMetric(executionResult, "executionTime");
        double memoryUsed = getDoubleMetric(executionResult, "memoryUsed");

        Submission submission = new Submission();
        submission.setUser(user);
        submission.setProblem(libraryProblem); 
        submission.setCustomProblemId(customProblemId);
        submission.setContestId(submissionDto.getContestId()); 
        submission.setLanguage(submissionDto.getLanguage());
        submission.setSourceCode(submissionDto.getSourceCode());
        submission.setStatus(finalStatus);
        submission.setExecutionTime(executionTime);
        submission.setMemoryUsed(memoryUsed);

        Submission savedSubmission = submissionRepository.save(submission);
        SubmissionDto resultDto = mapToDto(savedSubmission);
        resultDto.setTestCases(populatedCases);

        return resultDto;
    }

    @Override
    @Transactional
    public void deleteSubmission(Long id) {
        Submission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + id));
        submissionRepository.delete(submission);
    }

    private boolean isSuccessfulEngineStatus(String status) {
        return "SUCCESS".equals(status) || "ACCEPTED".equals(status);
    }

    private SubmissionStatus mapEngineStatus(String engineStatus) {
        if (engineStatus == null) return SubmissionStatus.RUNTIME_ERROR;

        return switch (engineStatus) {
            case "SUCCESS", "ACCEPTED" -> SubmissionStatus.ACCEPTED;
            case "WRONG_ANSWER" -> SubmissionStatus.WRONG_ANSWER;
            case "TIME_LIMIT_EXCEEDED" -> SubmissionStatus.TIME_LIMIT_EXCEEDED;
            case "MEMORY_LIMIT_EXCEEDED" -> SubmissionStatus.MEMORY_LIMIT_EXCEEDED;
            case "COMPILATION_ERROR" -> SubmissionStatus.COMPILATION_ERROR;
            default -> SubmissionStatus.RUNTIME_ERROR;
        };
    }

    private double getDoubleMetric(Map<String, Object> result, String key) {
        Object value = result.get(key);
        return value instanceof Number number ? number.doubleValue() : 0.0;
    }

    private SubmissionDto mapToDto(Submission submission) {
        SubmissionDto dto = new SubmissionDto();
        dto.setId(submission.getId());
        dto.setUserId(submission.getUser().getId());
        dto.setContestId(submission.getContestId());

        if (submission.getProblem() != null) {
            dto.setProblemId(submission.getProblem().getId());
            dto.setProblemTitle(submission.getProblem().getTitle());
        } else if (submission.getCustomProblemId() != null) {
            dto.setProblemId(submission.getCustomProblemId());
            dto.setProblemTitle("Custom Contest Problem");
        }

        dto.setLanguage(submission.getLanguage());
        dto.setSourceCode(submission.getSourceCode());
        dto.setStatus(submission.getStatus());
        dto.setExecutionTime(submission.getExecutionTime());
        dto.setMemoryUsed(submission.getMemoryUsed());
        dto.setSubmittedAt(submission.getSubmittedAt());
        return dto;
    }
}

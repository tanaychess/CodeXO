package com.codexo.controller;

import com.codexo.entity.Problem;
import com.codexo.entity.TestCase;
import com.codexo.entity.User;
import com.codexo.enums.SubmissionStatus;
import com.codexo.repository.ProblemRepository;
import com.codexo.repository.SubmissionRepository;
import com.codexo.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/problems")
public class ProblemController {

    private final ProblemRepository problemRepository;
    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;

    public ProblemController(ProblemRepository problemRepository, 
                             SubmissionRepository submissionRepository, 
                             UserRepository userRepository) {
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getProblemById(@PathVariable Long id) {
        return problemRepository.findByIdWithTestCases(id)
                .map(p -> ResponseEntity.ok(mapToProblemDetailMap(p)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/batch")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getProblemsBatch(@RequestParam List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        List<Problem> problems = problemRepository.findAllByIdsWithTestCases(ids);
        List<Map<String, Object>> responseList = problems.stream()
                .map(this::mapToProblemDetailMap)
                .collect(Collectors.toList());

        return ResponseEntity.ok(responseList);
    }

    @GetMapping("/dashboard")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getDashboardProblems(
            @RequestParam(required = false) String topic,
            Authentication authentication) {
        
        Long targetUserId = null;
        if (authentication != null && authentication.isAuthenticated()) {
            try {
                String currentUsername = authentication.getName();
                User currentUser = userRepository.findByEmail(currentUsername)
                        .or(() -> userRepository.findByUsername(currentUsername))
                        .orElse(null);
                if (currentUser != null) {
                    targetUserId = currentUser.getId();
                }
            } catch (Exception ignored) {}
        }

        List<Problem> problems;
        if (topic != null && !topic.trim().isEmpty()) {
            problems = problemRepository.findByTopicIgnoreCase(topic.trim());
        } else {
            problems = problemRepository.findAll();
        }

        List<Object[]> globalStatsRaw = submissionRepository.getGlobalProblemStats();
        Map<Long, long[]> globalStatsMap = new HashMap<>();
        for (Object[] row : globalStatsRaw) {
            Long problemId = (Long) row[0];
            long total = (Long) row[1];
            long accepted = row[2] != null ? ((Number) row[2]).longValue() : 0L;
            globalStatsMap.put(problemId, new long[]{total, accepted});
        }

        Map<Long, Boolean> userHasSolvedMap = new HashMap<>();
        Map<Long, Boolean> userHasAttemptedMap = new HashMap<>();

        if (targetUserId != null) {
            List<Object[]> userStatusesRaw = submissionRepository.getUserProblemStatuses(targetUserId);
            for (Object[] row : userStatusesRaw) {
                Long problemId = (Long) row[0];
                SubmissionStatus status = (SubmissionStatus) row[1];
                if (status == SubmissionStatus.ACCEPTED) {
                    userHasSolvedMap.put(problemId, true);
                }
                userHasAttemptedMap.put(problemId, true);
            }
        }

        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Problem p : problems) {
            long[] stats = globalStatsMap.getOrDefault(p.getId(), new long[]{0L, 0L});
            long totalGlobal = stats[0];
            long totalAccepted = stats[1];

            double calculatedAcceptance = totalGlobal == 0 ? 0.0 : ((double) totalAccepted / totalGlobal) * 100.0;

            String professionalStatus = "UNATTEMPTED";
            if (userHasSolvedMap.containsKey(p.getId())) {
                professionalStatus = "SOLVED";
            } else if (userHasAttemptedMap.containsKey(p.getId())) {
                professionalStatus = "ATTEMPTED";
            }

            Map<String, Object> map = new HashMap<>();
            map.put("id", p.getId());
            map.put("title", p.getTitle());
            map.put("topic", p.getTopic());
            map.put("difficulty", p.getDifficulty() != null ? p.getDifficulty().name() : "EASY");
            map.put("acceptanceRate", Math.round(calculatedAcceptance * 10.0) / 10.0);
            map.put("userStatus", professionalStatus);

            responseList.add(map);
        }

        responseList.sort((a, b) -> Long.compare((Long) a.get("id"), (Long) b.get("id")));
        return ResponseEntity.ok(responseList);
    }

    private Map<String, Object> mapToProblemDetailMap(Problem p) {
        Map<String, Object> response = new HashMap<>();
        response.put("id", p.getId());
        response.put("title", p.getTitle());
        response.put("description", p.getDescription());
        response.put("difficulty", p.getDifficulty() != null ? p.getDifficulty().name() : "EASY");
        response.put("topic", p.getTopic());
        response.put("timeLimit", p.getTimeLimit() != null ? p.getTimeLimit() : 5.0);
        response.put("memoryLimit", p.getMemoryLimit() != null ? p.getMemoryLimit() : 256.0);
        response.put("constraints", p.getConstraints());
        response.put("inputFormat", p.getInputFormat());
        response.put("outputFormat", p.getOutputFormat());
        response.put("editorial", p.getEditorial());
        response.put("hint", p.getHint());
        response.put("sampleInput", p.getSampleInput());
        response.put("sampleOutput", p.getSampleOutput());

        response.put("starterCodeJava", p.getStarterCodeJava());
        response.put("starterCodeCpp", p.getStarterCodeCpp());
        response.put("starterCodePython", p.getStarterCodePython());
        response.put("starterCodeJavascript", p.getStarterCodeJavaScript());

        List<Map<String, Object>> testCasesList = new ArrayList<>();
        if (p.getTestCases() != null) {
            for (TestCase tc : p.getTestCases()) {
                Map<String, Object> tcMap = new HashMap<>();
                tcMap.put("id", tc.getId());
                tcMap.put("input", tc.getInput());
                tcMap.put("expectedOutput", tc.isHidden() ? null : tc.getExpectedOutput());
                tcMap.put("sample", tc.isSample());
                tcMap.put("hidden", tc.isHidden());
                tcMap.put("timeLimit", tc.getTimeLimit());
                testCasesList.add(tcMap);
            }
        }
        response.put("testCases", testCasesList);
        return response;
    }
}

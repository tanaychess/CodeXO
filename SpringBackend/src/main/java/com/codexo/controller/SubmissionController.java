package com.codexo.controller;

import com.codexo.dto.SubmissionDto;
import com.codexo.dto.UserDto;
import com.codexo.entity.TestCase;
import com.codexo.entity.User;
import com.codexo.enums.Language;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.ProblemRepository;
import com.codexo.repository.UserRepository;
import com.codexo.security.AccessGuard;
import com.codexo.service.CodeExecutionService;
import com.codexo.service.SubmissionService;
import com.codexo.service.UserService;
import com.codexo.util.JudgeOutputComparator;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/submissions")
public class SubmissionController {

    private final SubmissionService submissionService;
    private final ProblemRepository problemRepository;
    private final CodeExecutionService codeExecutionService;
    private final UserService userService; 
    private final UserRepository userRepository;

    public SubmissionController(SubmissionService submissionService, 
                                ProblemRepository problemRepository, 
                                CodeExecutionService codeExecutionService, 
                                UserService userService, 
                                UserRepository userRepository) {
        this.submissionService = submissionService;
        this.problemRepository = problemRepository;
        this.codeExecutionService = codeExecutionService;
        this.userService = userService;
        this.userRepository = userRepository;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')") 
    public ResponseEntity<List<SubmissionDto>> getAllSubmissions() {
        return ResponseEntity.ok(submissionService.getAllSubmissions());
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<SubmissionDto>> getSubmissionsByUser(@PathVariable Long userId, Authentication authentication) {
        UserDto targetUser = userService.getUserById(userId);

        boolean isAllowed = AccessGuard.isAdmin(authentication)
                || AccessGuard.isSelf(authentication, targetUser.getUsername())
                || AccessGuard.isSelf(authentication, targetUser.getEmail());

        if (!isAllowed) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        return ResponseEntity.ok(submissionService.getSubmissionsByUserId(userId));
    }

    @GetMapping("/problem/{problemId}")
    public ResponseEntity<List<SubmissionDto>> getSubmissionsByProblem(@PathVariable Long problemId) {
        return ResponseEntity.ok(submissionService.getSubmissionsByProblemId(problemId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SubmissionDto> getSubmission(@PathVariable Long id, Authentication authentication) {
        SubmissionDto submission = submissionService.getSubmissionById(id);
        if (submission == null) {
            return ResponseEntity.notFound().build();
        }

        UserDto owner = userService.getUserById(submission.getUserId());

        boolean isAllowed = AccessGuard.isAdmin(authentication)
                || AccessGuard.isSelf(authentication, owner.getUsername())
                || AccessGuard.isSelf(authentication, owner.getEmail());

        if (!isAllowed) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        return ResponseEntity.ok(submission);
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')") 
    public ResponseEntity<SubmissionDto> addSubmission(@Valid @RequestBody SubmissionDto submissionDto) {
        return new ResponseEntity<>(submissionService.createSubmission(submissionDto), HttpStatus.CREATED);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')") 
    public ResponseEntity<Void> deleteSubmission(@PathVariable Long id) {
        submissionService.deleteSubmission(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/run")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> runCodeSnippet(@RequestBody Map<String, Object> requestBody) {
        if (requestBody.get("problemId") == null || requestBody.get("language") == null || requestBody.get("code") == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Missing required payload variables (problemId, language, or code)."));
        }

        Long parsedProblemId;
        try {
            parsedProblemId = Long.parseLong(requestBody.get("problemId").toString().trim());
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid problemId format. Expected a numeric ID."));
        }

        String language = requestBody.get("language").toString().trim();
        try {
            Language.valueOf(language.toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Unsupported programming language: " + language));
        }

        String code = requestBody.get("code").toString();

        return problemRepository.findByIdWithTestCases(parsedProblemId).map(problem -> {
            var systemTestCases = problem.getTestCases();
            if (systemTestCases == null || systemTestCases.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "No test cases configured for this problem."));
            }

            List<TestCase> targetCases = systemTestCases.stream()
                    .filter(TestCase::isSample)
                    .collect(Collectors.toList());

            if (targetCases.isEmpty()) {
                targetCases = systemTestCases;
            }

            String aggregatedInputStr = targetCases.stream()
                    .map(tc -> tc.getInput() != null ? tc.getInput().trim() : "")
                    .collect(Collectors.joining("\n---case---\n"));

            Double timeLimit = problem.getTimeLimit() != null ? problem.getTimeLimit() : 5.0;
            Double memoryLimit = problem.getMemoryLimit() != null ? problem.getMemoryLimit() : 256.0;

            Map<String, Object> executionResult = codeExecutionService.executeDynamic(
                    code, 
                    language, 
                    aggregatedInputStr, 
                    timeLimit, 
                    memoryLimit
            );

            List<Map<String, Object>> engineCases = (List<Map<String, Object>>) executionResult.get("testCases");
            List<Map<String, Object>> fullyPopulatedCases = new ArrayList<>();
            
            String globalVerdict = "ACCEPTED";

            if (engineCases != null) {
                for (int i = 0; i < engineCases.size(); i++) {
                    Map<String, Object> currentCase = new HashMap<>(engineCases.get(i));
                    TestCase dbCase = i < targetCases.size() ? targetCases.get(i) : targetCases.get(targetCases.size() - 1);

                    String expected = dbCase.getExpectedOutput() != null ? dbCase.getExpectedOutput() : "";
                    String actual = currentCase.get("output") != null ? currentCase.get("output").toString() : "";

                    currentCase.put("input", dbCase.getInput());
                    currentCase.put("expected", expected);
                    currentCase.put("actual", actual);

                    String caseStatus = currentCase.getOrDefault("status", "SUCCESS").toString();
                    
                    if ("SUCCESS".equals(caseStatus)) {
                        if (!JudgeOutputComparator.isMatch(expected, actual)) {
                            currentCase.put("status", "WRONG_ANSWER");
                            if ("ACCEPTED".equals(globalVerdict)) {
                                globalVerdict = "WRONG_ANSWER";
                            }
                        } else {
                            currentCase.put("status", "ACCEPTED");
                        }
                    } else {
                        if ("ACCEPTED".equals(globalVerdict) || "WRONG_ANSWER".equals(globalVerdict)) {
                            globalVerdict = caseStatus;
                        }
                    }
                    fullyPopulatedCases.add(currentCase);
                }
                executionResult.put("testCases", fullyPopulatedCases);
            }
            
            executionResult.put("status", globalVerdict);

            return ResponseEntity.ok(executionResult);
        }).orElse(ResponseEntity.status(404).body(Map.of("error", "Target challenge not found.")));
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submitCodeSnippet(@RequestBody Map<String, Object> requestBody, Authentication authentication) {
        if (requestBody.get("problemId") == null || requestBody.get("language") == null || requestBody.get("code") == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Missing required payload variables (problemId, language, or code)."));
        }

        Long parsedProblemId;
        try {
            parsedProblemId = Long.parseLong(requestBody.get("problemId").toString().trim());
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid problemId format. Expected a numeric ID."));
        }

        String langStr = requestBody.get("language").toString().toUpperCase().trim();
        Language parsedLang;
        try {
            parsedLang = Language.valueOf(langStr);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Unsupported programming language: " + langStr));
        }

        String currentUsername = authentication.getName();
        User currentUser = userRepository.findByEmail(currentUsername)
                .or(() -> userRepository.findByUsername(currentUsername))
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user profile not found."));

        SubmissionDto submissionDto = new SubmissionDto();
        submissionDto.setProblemId(parsedProblemId);
        submissionDto.setUserId(currentUser.getId()); 
        submissionDto.setLanguage(parsedLang);
        submissionDto.setSourceCode(requestBody.get("code").toString());

        SubmissionDto processedSubmission = submissionService.createSubmission(submissionDto);
        return new ResponseEntity<>(processedSubmission, HttpStatus.CREATED);
    }
}

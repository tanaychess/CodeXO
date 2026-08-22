package com.codexo.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

public class ContestDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotBlank(message = "Title cannot be empty")
        private String title;
        
        @NotBlank(message = "Description cannot be empty")
        private String description;
        
        @NotBlank(message = "Start time cannot be empty")
        private String startTime; 
        
        @NotBlank(message = "End time cannot be empty")
        private String endTime;
        
        private Integer durationMinutes;
        
        @JsonProperty("isPrivate")
        private boolean isPrivate;
        
        private Long hostUserId; 
        
        private List<String> allowedLanguages;
        private List<Long> selectedProblemIds;
        
        @Valid
        private List<CustomProblemDto> customProblems;
        
        private List<String> invitedEmailsList;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CustomProblemDto {
        private Long id; 
        @NotBlank(message = "Problem title is required")
        private String title;
        @NotBlank(message = "Problem description is required")
        private String description;
        private String constraints;
        private String starterCodeJava;
        private String starterCodeCpp;
        private String starterCodePython;
        private String starterCodeJavaScript;
        private String difficulty;
        private String topic;
        private Integer totalPoints; 
        private List<String> allowedLanguages;
        
        @Valid
        private List<TestCaseDto> testCases;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TestCaseDto {
        @NotBlank(message = "Test case input cannot be blank")
        private String input;
        @NotBlank(message = "Test case output cannot be blank")
        private String expectedOutput;
        private boolean hidden;
    }
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InviteDto {
        private String email;
        private String status;
        private LocalDateTime lastAttemptAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String title;
        private String description;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private Integer durationMinutes;
        @JsonProperty("isPrivate")
        private boolean isPrivate;
        private Long hostUserId;
        private String hostUsername;
        private List<Long> problemIds;
        private List<CustomProblemDto> customProblems;
        private List<String> invitedEmails;
        private List<InviteDto> invitedCandidatesDetails;
        private int totalParticipants;
        private String status; 
        private boolean hasAttempted;

        private LocalDateTime userStartedAt;
        private LocalDateTime userEndTime;
        private Long remainingSeconds;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class WarningResponse {
        private int strikesCount;
        private boolean disqualified;
        private String message;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class LeaderboardEntry {
        private Long userId;
        private String username;
        private int score;
        private int warningStrikes;
        private boolean autoSubmitted;
        private int rank;
        private int problemsSolved;
        private double avgExecutionTime;
        private double avgMemoryUsed;
    }
}

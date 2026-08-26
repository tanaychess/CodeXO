package com.codexo.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.*;

@Entity
@Table(name = "contests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Contest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    @Builder.Default
    @Column(nullable = false)
    private Long version = 0L;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;
    
    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Column(name = "is_private", nullable = false)
    @JsonProperty("isPrivate")
    private boolean isPrivate;

    @Column(name = "share_code", nullable = false, unique = true)
    private String shareCode;

    @ManyToOne(fetch = FetchType.LAZY) 
    @JoinColumn(name = "host_id", nullable = false)
    private User host;

    @Builder.Default
    @ManyToMany(fetch = FetchType.LAZY) 
    @JoinTable(
        name = "contest_library_problems",
        joinColumns = @JoinColumn(name = "contest_id"),
        inverseJoinColumns = @JoinColumn(name = "problem_id")
    )
    private List<Problem> libraryProblems = new ArrayList<>();

    @Builder.Default
    @OneToMany(mappedBy = "contest", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<ContestProblem> contestProblems = new ArrayList<>();

    public void addContestProblem(ContestProblem problem) {
        contestProblems.add(problem);
        problem.setContest(this);
    }

    @Builder.Default
    @ElementCollection(fetch = FetchType.LAZY) 
    @CollectionTable(name = "contest_invited_candidates", joinColumns = @JoinColumn(name = "contest_id"))
    private List<InvitedCandidate> invitedCandidates = new ArrayList<>();

    @Builder.Default
    @ElementCollection(fetch = FetchType.LAZY) 
    @CollectionTable(name = "contest_participants", joinColumns = @JoinColumn(name = "contest_id"))
    private List<ParticipantState> participants = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (version == null) version = 0L;
        if (shareCode == null || shareCode.isBlank()) {
            shareCode = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
        if (invitedCandidates == null) invitedCandidates = new ArrayList<>();
        if (libraryProblems == null) libraryProblems = new ArrayList<>();
        if (contestProblems == null) contestProblems = new ArrayList<>();
        if (participants == null) participants = new ArrayList<>();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
        if (version == null) version = 0L;
    }
    
    @Embeddable
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InvitedCandidate {
        private String email;
        private LocalDateTime invitedAt;
        
        @Builder.Default
        @Column(name = "email_status")
        private String emailStatus = "PENDING";
        
        @Column(name = "last_attempt_at")
        private LocalDateTime lastAttemptAt;

        @Column(name = "contest_password")
        private String contestPassword; 
    }

    @Embeddable
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ParticipantState {
        private Long userId;
        private String userEmail;
        private String username;
        private LocalDateTime joinedAt;
        private LocalDateTime startedAt;
        
        @Builder.Default
        private int warningStrikes = 0;
        
        @Builder.Default
        private boolean isAutoSubmitted = false;

        @Builder.Default
        private int score = 0;
        
        @Transient
        private int problemsSolved;
        
        @Transient
        private double avgExecutionTime;
        
        @Transient
        private double avgMemoryUsed;

        @Builder.Default
        private Boolean completed = false; 

        public boolean isCompleted() {
            return Boolean.TRUE.equals(this.completed);
        }
    }
}

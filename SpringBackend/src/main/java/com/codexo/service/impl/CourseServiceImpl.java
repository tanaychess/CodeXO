package com.codexo.service.impl;

import com.codexo.dto.CourseAttemptDto;
import com.codexo.entity.Course;
import com.codexo.entity.CourseAttempt;
import com.codexo.entity.CourseQuestion;
import com.codexo.entity.User;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.CourseAttemptRepository;
import com.codexo.repository.CourseRepository;
import com.codexo.repository.UserRepository;
import com.codexo.service.CertificateService;
import com.codexo.service.CourseService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final CertificateService certificateService;
    private final CourseAttemptRepository courseAttemptRepository;

    public CourseServiceImpl(CourseRepository courseRepository, 
                             UserRepository userRepository, 
                             CertificateService certificateService,
                             CourseAttemptRepository courseAttemptRepository) {
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
        this.certificateService = certificateService;
        this.courseAttemptRepository = courseAttemptRepository;
    }

    @Override
    @Transactional
    public List<Course> getActiveCourses() {
        List<Course> active = courseRepository.findByIsActiveTrue();
        if (active.isEmpty() && courseRepository.count() == 0) {
            seedDefaultCourses();
            active = courseRepository.findByIsActiveTrue();
        }
        return active;
    }

    @Override
    @Transactional(readOnly = true) 
    public Course getCourseById(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
    }

    @Override
    @Transactional
    public Course createCourse(Course course) {
        if (course.getQuestions() != null) {
            for (CourseQuestion q : course.getQuestions()) {
                q.setCourse(course); 
            }
        }
        return courseRepository.save(course);
    }

    @Override
    @Transactional
    public boolean evaluateQuiz(Long courseId, String username, Map<Long, Integer> userAnswers) {
        Map<String, Object> result = evaluateQuizDetails(courseId, username, userAnswers);
        return Boolean.TRUE.equals(result.get("passed"));
    }

    @Override
    @Transactional
    public Map<String, Object> evaluateQuizDetails(Long courseId, String username, Map<Long, Integer> userAnswers) {
        Course course = getCourseById(courseId);
        User user = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmail(username))
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        if (course.getQuestions() == null || course.getQuestions().isEmpty()) {
            return Map.of(
                    "passed", false,
                    "scorePercent", 0,
                    "correctCount", 0,
                    "totalQuestions", 0,
                    "message", "This course does not have any questions available."
            );
        }

        int correctCount = 0;
        int totalQuestions = course.getQuestions().size();

        // Convert incoming map keys to Long to handle String vs Long map key serialization safely
        Map<Long, Integer> normalizedAnswers = new HashMap<>();
        if (userAnswers != null) {
            for (Map.Entry<?, Integer> entry : userAnswers.entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    try {
                        Long qId = Long.valueOf(entry.getKey().toString());
                        normalizedAnswers.put(qId, entry.getValue());
                    } catch (NumberFormatException ignored) {}
                }
            }
        }

        for (CourseQuestion question : course.getQuestions()) {
            Integer submittedAnswerIndex = normalizedAnswers.get(question.getId());
            if (submittedAnswerIndex != null && submittedAnswerIndex.equals(question.getCorrectOptionIndex())) {
                correctCount++;
            }
        }

        double scorePercentage = Math.round(((double) correctCount / totalQuestions) * 1000.0) / 10.0;
        boolean passed = scorePercentage >= 70.0;

        // Save candidate attempt record
        try {
            CourseAttempt attempt = CourseAttempt.builder()
                    .user(user)
                    .course(course)
                    .scorePercent(scorePercentage)
                    .correctCount(correctCount)
                    .totalQuestions(totalQuestions)
                    .passed(passed)
                    .attemptedAt(LocalDateTime.now())
                    .build();
            courseAttemptRepository.save(attempt);
        } catch (Exception e) {
            System.err.println("Failed to save CourseAttempt record: " + e.getMessage());
        }

        if (passed) {
            try {
                certificateService.issueCourseCertificate(user.getId(), course.getTitle());
            } catch (Exception ignored) {
                // If certificate is already claimed or generated, exception is safely ignored
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("passed", passed);
        response.put("scorePercent", scorePercentage);
        response.put("correctCount", correctCount);
        response.put("totalQuestions", totalQuestions);
        response.put("message", passed 
                ? "Congratulations! You passed the course with " + scorePercentage + "% score." 
                : "You scored " + scorePercentage + "%. You need at least 70% to pass. Try again!");

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseAttemptDto> getAllCourseAttempts() {
        List<CourseAttempt> attempts = courseAttemptRepository.findAllByOrderByAttemptedAtDesc();
        return attempts.stream().map(a -> {
            String username = "Anonymous";
            String userEmail = "N/A";
            Long userId = null;

            try {
                if (a.getUser() != null) {
                    userId = a.getUser().getId();
                    username = a.getUser().getUsername() != null ? a.getUser().getUsername() : "Anonymous";
                    userEmail = a.getUser().getEmail() != null ? a.getUser().getEmail() : "N/A";
                }
            } catch (Exception ignored) {
                // Catches EntityNotFoundException in case referenced User record was deleted
            }

            Long courseId = null;
            String courseTitle = "General Course";
            String courseSkill = "GENERAL";

            try {
                if (a.getCourse() != null) {
                    courseId = a.getCourse().getId();
                    courseTitle = a.getCourse().getTitle() != null ? a.getCourse().getTitle() : "General Course";
                    courseSkill = a.getCourse().getSkill() != null ? a.getCourse().getSkill() : "GENERAL";
                }
            } catch (Exception ignored) {}

            return CourseAttemptDto.builder()
                    .id(a.getId())
                    .userId(userId)
                    .username(username)
                    .userEmail(userEmail)
                    .courseId(courseId)
                    .courseTitle(courseTitle)
                    .courseSkill(courseSkill)
                    .scorePercent(a.getScorePercent())
                    .correctCount(a.getCorrectCount())
                    .totalQuestions(a.getTotalQuestions())
                    .passed(a.isPassed())
                    .attemptedAt(a.getAttemptedAt())
                    .build();
        }).toList();
    }
    
    @Override
    @Transactional
    public Course updateCourse(Long id, Course updatedCourse) {
        Course existingCourse = getCourseById(id);

        existingCourse.setTitle(updatedCourse.getTitle());
        existingCourse.setDescription(updatedCourse.getDescription());
        existingCourse.setSkill(updatedCourse.getSkill());
        existingCourse.setActive(updatedCourse.isActive());

        existingCourse.getQuestions().clear();
        if (updatedCourse.getQuestions() != null) {
            for (CourseQuestion q : updatedCourse.getQuestions()) {
                q.setCourse(existingCourse);
                existingCourse.getQuestions().add(q);
            }
        }

        return courseRepository.save(existingCourse);
    }

    @Override
    @Transactional
    public void deleteCourse(Long id) {
        if (!courseRepository.existsById(id)) {
            throw new ResourceNotFoundException("Course not found with id: " + id);
        }
        courseRepository.deleteById(id);
    }

    private void seedDefaultCourses() {
        try {
            // 1. Java Core & OOP
            Course c1 = Course.builder()
                    .title("Java Core & Object-Oriented Mastery")
                    .description("Test your expertise in Java OOP principles, JVM memory management, collections, and exception handling.")
                    .skill("JAVA")
                    .isActive(true)
                    .questions(new ArrayList<>())
                    .build();

            c1.getQuestions().add(CourseQuestion.builder().course(c1)
                    .questionText("Which of the following is NOT a feature of Java?")
                    .options(List.of("Object-Oriented", "Direct Use of Explicit Pointers", "Portable & Architecture Neutral", "Dynamic & Multi-threaded"))
                    .correctOptionIndex(1).build());

            c1.getQuestions().add(CourseQuestion.builder().course(c1)
                    .questionText("Which memory structure in the JVM is shared across all threads?")
                    .options(List.of("Program Counter (PC) Register", "Thread Stack", "JVM Heap", "Native Method Stack"))
                    .correctOptionIndex(2).build());

            c1.getQuestions().add(CourseQuestion.builder().course(c1)
                    .questionText("What is the evaluated output of `System.out.println(10 + 20 + \"CodeXO\");`?")
                    .options(List.of("1020CodeXO", "30CodeXO", "CodeXO1020", "Compile-time Error"))
                    .correctOptionIndex(1).build());

            c1.getQuestions().add(CourseQuestion.builder().course(c1)
                    .questionText("Which root interface does `java.util.HashMap` implement?")
                    .options(List.of("Collection", "List", "Map", "Set"))
                    .correctOptionIndex(2).build());

            c1.getQuestions().add(CourseQuestion.builder().course(c1)
                    .questionText("Which modifier prevents a class from being inherited or a method from being overridden?")
                    .options(List.of("static", "final", "abstract", "private"))
                    .correctOptionIndex(1).build());

            courseRepository.save(c1);

            // 2. Python Data Structures
            Course c2 = Course.builder()
                    .title("Python Data Structures & Algorithms")
                    .description("Validate your understanding of Python built-in data types, time complexities, closures, and object structures.")
                    .skill("PYTHON")
                    .isActive(true)
                    .questions(new ArrayList<>())
                    .build();

            c2.getQuestions().add(CourseQuestion.builder().course(c2)
                    .questionText("What is the average time complexity for key lookup in a Python dictionary?")
                    .options(List.of("O(n)", "O(log n)", "O(1)", "O(n log n)"))
                    .correctOptionIndex(2).build());

            c2.getQuestions().add(CourseQuestion.builder().course(c2)
                    .questionText("Which of the following built-in Python sequence types is immutable?")
                    .options(List.of("List", "Dictionary", "Tuple", "Set"))
                    .correctOptionIndex(2).build());

            c2.getQuestions().add(CourseQuestion.builder().course(c2)
                    .questionText("What type does `type([])` return in Python 3?")
                    .options(List.of("<class 'tuple'>", "<class 'list'>", "<class 'array'>", "<class 'dict'>"))
                    .correctOptionIndex(1).build());

            c2.getQuestions().add(CourseQuestion.builder().course(c2)
                    .questionText("What does `*args` unpack in a Python function definition?")
                    .options(List.of("Keyword arguments as dict", "Variable positional arguments as tuple", "Default argument values", "Global scope variables"))
                    .correctOptionIndex(1).build());

            c2.getQuestions().add(CourseQuestion.builder().course(c2)
                    .questionText("Which block is used for exception handling in Python?")
                    .options(List.of("try / catch", "try / except", "do / handle", "catch / throw"))
                    .correctOptionIndex(1).build());

            courseRepository.save(c2);

            // 3. JavaScript & Modern Web Architecture
            Course c3 = Course.builder()
                    .title("JavaScript & Modern Web Architecture")
                    .description("Demonstrate mastery of ES6+ syntax, Closures, Event Loop, Promises, and Async/Await execution.")
                    .skill("JAVASCRIPT")
                    .isActive(true)
                    .questions(new ArrayList<>())
                    .build();

            c3.getQuestions().add(CourseQuestion.builder().course(c3)
                    .questionText("What will `console.log(typeof NaN)` evaluate to in JavaScript?")
                    .options(List.of("'undefined'", "'number'", "'NaN'", "'object'"))
                    .correctOptionIndex(1).build());

            c3.getQuestions().add(CourseQuestion.builder().course(c3)
                    .questionText("Which native method parses a valid JSON string into a JavaScript value?")
                    .options(List.of("JSON.stringify()", "JSON.parse()", "JSON.toObject()", "Object.parseJSON()"))
                    .correctOptionIndex(1).build());

            c3.getQuestions().add(CourseQuestion.builder().course(c3)
                    .questionText("What is a closure in JavaScript?")
                    .options(List.of("A function that runs immediately upon declaration", "A function bundled with references to its surrounding lexical environment", "A method that hides class properties", "A process that terminates event loops"))
                    .correctOptionIndex(1).build());

            c3.getQuestions().add(CourseQuestion.builder().course(c3)
                    .questionText("What does strict equality operator (`===`) verify in JavaScript?")
                    .options(List.of("Only value equality with type conversion", "Both value equality and type equality without implicit coercion", "Only memory reference identity", "Prototype chain inheritance"))
                    .correctOptionIndex(1).build());

            c3.getQuestions().add(CourseQuestion.builder().course(c3)
                    .questionText("Which keyword declares a block-scoped variable that cannot be reassigned?")
                    .options(List.of("var", "let", "const", "static"))
                    .correctOptionIndex(2).build());

            courseRepository.save(c3);

        } catch (Exception e) {
            System.err.println("Default course seeding skipped: " + e.getMessage());
        }
    }
}

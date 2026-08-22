package com.codexo.repository;

import com.codexo.entity.CourseAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CourseAttemptRepository extends JpaRepository<CourseAttempt, Long> {

    @Query("SELECT ca FROM CourseAttempt ca LEFT JOIN FETCH ca.user LEFT JOIN FETCH ca.course ORDER BY ca.attemptedAt DESC")
    List<CourseAttempt> findAllByOrderByAttemptedAtDesc();

    @Query("SELECT ca FROM CourseAttempt ca LEFT JOIN FETCH ca.user LEFT JOIN FETCH ca.course WHERE ca.course.id = :courseId ORDER BY ca.attemptedAt DESC")
    List<CourseAttempt> findByCourseIdOrderByAttemptedAtDesc(@Param("courseId") Long courseId);

    @Query("SELECT ca FROM CourseAttempt ca LEFT JOIN FETCH ca.user LEFT JOIN FETCH ca.course WHERE ca.user.id = :userId ORDER BY ca.attemptedAt DESC")
    List<CourseAttempt> findByUserIdOrderByAttemptedAtDesc(@Param("userId") Long userId);
}

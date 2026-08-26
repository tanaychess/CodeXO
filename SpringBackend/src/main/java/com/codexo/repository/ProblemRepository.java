package com.codexo.repository;

import com.codexo.entity.Problem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProblemRepository extends JpaRepository<Problem, Long> {

    List<Problem> findByTopic(String topic);

    List<Problem> findByTopicIgnoreCase(String topic);

    @Query("SELECT DISTINCT p FROM Problem p LEFT JOIN FETCH p.testCases WHERE p.id = :id")
    Optional<Problem> findByIdWithTestCases(@Param("id") Long id);

    @Query("SELECT DISTINCT p FROM Problem p LEFT JOIN FETCH p.testCases WHERE p.id IN :ids")
    List<Problem> findAllByIdsWithTestCases(@Param("ids") List<Long> ids);

    @Modifying
    @Query(value = "DELETE FROM contest_library_problems WHERE problem_id = :id", nativeQuery = true)
    void removeProblemFromContests(@Param("id") Long id);
}

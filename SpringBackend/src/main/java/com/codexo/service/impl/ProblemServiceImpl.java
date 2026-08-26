package com.codexo.service.impl;

import com.codexo.dto.ProblemDto;
import com.codexo.dto.TestCaseDto;
import com.codexo.entity.Problem;
import com.codexo.entity.TestCase;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.ProblemRepository;
import com.codexo.repository.SubmissionRepository;
import com.codexo.service.ProblemService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional
public class ProblemServiceImpl implements ProblemService {

    private final ProblemRepository problemRepository;
    private final SubmissionRepository submissionRepository;

    public ProblemServiceImpl(ProblemRepository problemRepository, SubmissionRepository submissionRepository) {
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProblemDto> getAllProblems() {
        return problemRepository.findAll().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProblemDto> getProblemsByTopic(String topic) {
        return problemRepository.findByTopic(topic).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ProblemDto getProblemById(Long id) {
        Problem problem = problemRepository.findByIdWithTestCases(id)
                .orElseThrow(() -> new ResourceNotFoundException("Problem not found with id: " + id));
        return mapToDto(problem);
    }

    @Override
    public ProblemDto createProblem(ProblemDto problemDto) {
        Problem problem = mapToEntity(problemDto);
        problem.setCreatedAt(LocalDateTime.now());
        problem.setUpdatedAt(LocalDateTime.now());
        
        if (problemDto.getSampleInput() != null || problemDto.getSampleOutput() != null) {
            TestCase sampleCase = new TestCase();
            sampleCase.setProblem(problem);
            sampleCase.setInput(problemDto.getSampleInput() != null ? problemDto.getSampleInput() : "");
            sampleCase.setExpectedOutput(problemDto.getSampleOutput() != null ? problemDto.getSampleOutput() : "");
            sampleCase.setSample(true);
            sampleCase.setHidden(false);

            List<TestCase> testCases = new ArrayList<>();
            testCases.add(sampleCase);
            problem.setTestCases(testCases);
        }

        Problem savedProblem = problemRepository.save(problem);
        return mapToDto(savedProblem);
    }

    @Override
    public ProblemDto updateProblem(Long id, ProblemDto problemDto) {
        Problem problem = problemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Problem not found with id: " + id));

        problem.setTitle(problemDto.getTitle());
        problem.setDescription(problemDto.getDescription());
        problem.setDifficulty(problemDto.getDifficulty());
        problem.setTopic(problemDto.getTopic());
        problem.setStarterCodeJava(problemDto.getStarterCodeJava());
        problem.setStarterCodeCpp(problemDto.getStarterCodeCpp());
        problem.setStarterCodePython(problemDto.getStarterCodePython());
        problem.setStarterCodeJavaScript(problemDto.getStarterCodeJavaScript());
        problem.setTimeLimit(problemDto.getTimeLimit() != null ? problemDto.getTimeLimit() : 5.0);
        problem.setMemoryLimit(problemDto.getMemoryLimit() != null ? problemDto.getMemoryLimit() : 256.0);
        problem.setConstraints(problemDto.getConstraints());
        problem.setInputFormat(problemDto.getInputFormat());
        problem.setOutputFormat(problemDto.getOutputFormat());
        problem.setEditorial(problemDto.getEditorial());
        problem.setHint(problemDto.getHint()); 
        problem.setSampleInput(problemDto.getSampleInput());
        problem.setSampleOutput(problemDto.getSampleOutput());
        problem.setUpdatedAt(LocalDateTime.now());

        if (problemDto.getSampleInput() != null || problemDto.getSampleOutput() != null) {
            String newSampleInput = problemDto.getSampleInput() != null ? problemDto.getSampleInput() : "";
            String newSampleOutput = problemDto.getSampleOutput() != null ? problemDto.getSampleOutput() : "";

            Optional<TestCase> existingSample = problem.getTestCases().stream()
                    .filter(TestCase::isSample)
                    .findFirst();

            if (existingSample.isPresent()) {
                TestCase tc = existingSample.get();
                tc.setInput(newSampleInput);
                tc.setExpectedOutput(newSampleOutput);
            } else {
                TestCase sampleCase = new TestCase();
                sampleCase.setProblem(problem);
                sampleCase.setInput(newSampleInput);
                sampleCase.setExpectedOutput(newSampleOutput);
                sampleCase.setSample(true);
                sampleCase.setHidden(false);
                problem.getTestCases().add(sampleCase);
            }
        }

        Problem updatedProblem = problemRepository.save(problem);
        return mapToDto(updatedProblem);
    }

    @Override
    public void deleteProblem(Long id) {
        Problem problem = problemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Problem not found with id: " + id));

        problemRepository.removeProblemFromContests(id);

        if (submissionRepository != null) {
            try {
                submissionRepository.deleteByProblemId(id);
            } catch (Exception ignored) {}
        }

        problemRepository.delete(problem);
    }

    private ProblemDto mapToDto(Problem problem) {
        ProblemDto dto = new ProblemDto();
        dto.setId(problem.getId());
        dto.setTitle(problem.getTitle());
        dto.setDescription(problem.getDescription());
        dto.setDifficulty(problem.getDifficulty());
        dto.setTopic(problem.getTopic());
        dto.setStarterCodeJava(problem.getStarterCodeJava());
        dto.setStarterCodeCpp(problem.getStarterCodeCpp());
        dto.setStarterCodePython(problem.getStarterCodePython());
        dto.setStarterCodeJavaScript(problem.getStarterCodeJavaScript());
        dto.setTimeLimit(problem.getTimeLimit());
        dto.setMemoryLimit(problem.getMemoryLimit());
        dto.setConstraints(problem.getConstraints());
        dto.setInputFormat(problem.getInputFormat());
        dto.setOutputFormat(problem.getOutputFormat());
        dto.setEditorial(problem.getEditorial());
        dto.setHint(problem.getHint()); 
        dto.setSampleInput(problem.getSampleInput());
        dto.setSampleOutput(problem.getSampleOutput());
        dto.setCreatedAt(problem.getCreatedAt());
        dto.setUpdatedAt(problem.getUpdatedAt());

        if (problem.getTestCases() != null) {
            dto.setTestCases(problem.getTestCases().stream().map(tc -> {
                TestCaseDto tcDto = new TestCaseDto();
                tcDto.setId(tc.getId());
                tcDto.setInput(tc.getInput());
                tcDto.setExpectedOutput(tc.getExpectedOutput());
                tcDto.setSample(tc.isSample());
                tcDto.setHidden(tc.isHidden());
                tcDto.setTimeLimit(tc.getTimeLimit());
                return tcDto;
            }).collect(Collectors.toList()));
        }

        return dto;
    }

    private Problem mapToEntity(ProblemDto dto) {
        Problem entity = new Problem();
        entity.setTitle(dto.getTitle());
        entity.setDescription(dto.getDescription());
        entity.setDifficulty(dto.getDifficulty());
        entity.setTopic(dto.getTopic());
        entity.setStarterCodeJava(dto.getStarterCodeJava());
        entity.setStarterCodeCpp(dto.getStarterCodeCpp());
        entity.setStarterCodePython(dto.getStarterCodePython());
        entity.setStarterCodeJavaScript(dto.getStarterCodeJavaScript());
        entity.setTimeLimit(dto.getTimeLimit() != null ? dto.getTimeLimit() : 5.0);
        entity.setMemoryLimit(dto.getMemoryLimit() != null ? dto.getMemoryLimit() : 256.0);
        entity.setConstraints(dto.getConstraints());
        entity.setInputFormat(dto.getInputFormat());
        entity.setOutputFormat(dto.getOutputFormat());
        entity.setEditorial(dto.getEditorial());
        entity.setHint(dto.getHint()); 
        entity.setSampleInput(dto.getSampleInput());
        entity.setSampleOutput(dto.getSampleOutput());
        return entity;
    }
}

package com.codexo.service.impl;

import com.codexo.dto.UserDto;
import com.codexo.entity.User;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.CertificateRepository;
import com.codexo.repository.SubmissionRepository;
import com.codexo.repository.UserRepository;
import com.codexo.repository.SubmissionResultRepository;
import com.codexo.service.UserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;
    private final CertificateRepository certificateRepository;
    private final SubmissionResultRepository submissionResultRepository;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    private static final Set<String> ALLOWED_EXT = Set.of("jpg", "jpeg", "png", "webp");

    public UserServiceImpl(UserRepository userRepository,
                           SubmissionRepository submissionRepository,
                           CertificateRepository certificateRepository,
                           SubmissionResultRepository submissionResultRepository) {
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;
        this.certificateRepository = certificateRepository;
        this.submissionResultRepository = submissionResultRepository;
    }

    @Override
    public List<UserDto> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    public UserDto getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return mapToDto(user);
    }

    @Override
    public UserDto createUser(UserDto userDto) {
        User user = mapToEntity(userDto);
        if (user.getPassword() == null || user.getPassword().trim().isEmpty()) {
            user.setPassword("defaultSecretPassword123!");
        }
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());
        User savedUser = userRepository.save(user);
        return mapToDto(savedUser);
    }

    @Override
    @Transactional
    public UserDto updateUser(Long id, UserDto userDto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated()) {
            boolean isAdmin = auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ADMIN"));
            if (!isAdmin && !user.getEmail().equalsIgnoreCase(auth.getName()) && !user.getUsername().equalsIgnoreCase(auth.getName())) {
                throw new SecurityException("Unauthorized: You do not have permission to update this profile.");
            }
        }

        if (userDto.getEmail() != null && !user.getEmail().equalsIgnoreCase(userDto.getEmail()) 
                && userRepository.existsByEmail(userDto.getEmail())) {
            throw new IllegalArgumentException("The specified email address is already bound to another profile.");
        }

        if (userDto.getUsername() != null && !user.getUsername().equalsIgnoreCase(userDto.getUsername()) 
                && userRepository.existsByUsername(userDto.getUsername())) {
            throw new IllegalArgumentException("The specified username handle is already taken.");
        }

        String newName = userDto.getFullName() != null ? userDto.getFullName() : userDto.getName();
        if (newName != null && !newName.trim().isEmpty()) {
            user.setFullName(newName);
        }

        if (userDto.getUsername() != null && !userDto.getUsername().trim().isEmpty()) {
            user.setUsername(userDto.getUsername());
        }

        if (userDto.getEmail() != null && !userDto.getEmail().trim().isEmpty()) {
            user.setEmail(userDto.getEmail());
        }

        user.setPhone(userDto.getPhone());
        user.setGender(userDto.getGender());
        user.setBirthDate(userDto.getBirthDate());
        user.setBio(userDto.getBio());
        user.setGithubUrl(userDto.getGithubUrl());
        user.setLinkedinUrl(userDto.getLinkedinUrl());
        user.setPortfolioUrl(userDto.getPortfolioUrl());
        user.setPreferredLanguage(userDto.getPreferredLanguage());
        user.setLocation(userDto.getLocation());
        user.setInstitution(userDto.getInstitution());
        user.setDegree(userDto.getDegree());
        user.setGraduationYear(userDto.getGraduationYear());
        user.setSkills(userDto.getSkills());

        if (userDto.getOrganizationDetails() != null) {
            user.setOrganizationDetails(userDto.getOrganizationDetails());
        }

        user.setHostVerified(userDto.isHostVerified());
        if (userDto.getRole() != null) {
            user.setRole(userDto.getRole());
        }

        user.setUpdatedAt(LocalDateTime.now());

        User updatedUser = userRepository.save(user);
        return mapToDto(updatedUser);
    }

    @Override
    @Transactional
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        submissionResultRepository.deleteBySubmissionUserId(id);
        submissionRepository.deleteByUserId(id);
        certificateRepository.deleteByUserId(id);

        userRepository.delete(user);
    }

    private String getExtension(String filename) {
        if (filename == null) return "";
        int dotIndex = filename.lastIndexOf(".");
        return (dotIndex == -1) ? "" : filename.substring(dotIndex + 1).toLowerCase();
    }

    @Override
    @Transactional
    public UserDto uploadProfilePic(String identifier, MultipartFile file) {
        User user = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + identifier));

        try {
            String originalName = file.getOriginalFilename();
            String ext = getExtension(originalName);
            if (!ALLOWED_EXT.contains(ext)) {
                throw new IllegalArgumentException("Invalid file type. Allowed extensions: jpg, jpeg, png, webp");
            }

            try (InputStream is = file.getInputStream()) {
                BufferedImage image = ImageIO.read(is);
                if (image == null) {
                    throw new IllegalArgumentException("Uploaded file is not a valid image.");
                }
            }

            String fileName = UUID.randomUUID().toString() + "." + ext;
            Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
            
            if (!Files.exists(root)) {
                Files.createDirectories(root);
            }
            
            Path target = root.resolve(fileName).normalize();
            
            if (!target.startsWith(root)) {
                throw new SecurityException("Invalid upload path");
            }
            
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            
            String fileUrl = "/uploads/" + fileName;
            user.setProfilePic(fileUrl);
            
            return mapToDto(userRepository.save(user));
        } catch (IllegalArgumentException | SecurityException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Failed to store profile picture", e);
        }
    }

    private UserDto mapToDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setName(user.getFullName());
        dto.setRole(user.getRole());
        dto.setActive(user.isActive());
        
        dto.setProfilePic(user.getProfilePic());
        dto.setHostVerified(user.isHostVerified());
        dto.setOrganizationDetails(user.getOrganizationDetails());
        
        dto.setPhone(user.getPhone());
        dto.setGender(user.getGender());
        dto.setBirthDate(user.getBirthDate());
        dto.setBio(user.getBio());
        dto.setGithubUrl(user.getGithubUrl());
        dto.setLinkedinUrl(user.getLinkedinUrl());
        dto.setPortfolioUrl(user.getPortfolioUrl());
        dto.setPreferredLanguage(user.getPreferredLanguage());
        dto.setLocation(user.getLocation());
        dto.setInstitution(user.getInstitution());
        dto.setDegree(user.getDegree());
        dto.setGraduationYear(user.getGraduationYear());
        dto.setSkills(user.getSkills());

        dto.setCreatedAt(user.getCreatedAt());
        dto.setUpdatedAt(user.getUpdatedAt());
        return dto;
    }

    private User mapToEntity(UserDto dto) {
        User user = new User();
        user.setUsername(dto.getUsername());
        user.setEmail(dto.getEmail());
        String nameValue = dto.getFullName() != null ? dto.getFullName() : dto.getName();
        user.setFullName(nameValue);
        user.setRole(dto.getRole());
        user.setActive(dto.isActive());
        
        user.setPassword(dto.getPassword());

        user.setProfilePic(dto.getProfilePic());
        user.setHostVerified(dto.isHostVerified());
        user.setOrganizationDetails(dto.getOrganizationDetails());

        user.setPhone(dto.getPhone());
        user.setGender(dto.getGender());
        user.setBirthDate(dto.getBirthDate());
        user.setBio(dto.getBio());
        user.setGithubUrl(dto.getGithubUrl());
        user.setLinkedinUrl(dto.getLinkedinUrl());
        user.setPortfolioUrl(dto.getPortfolioUrl());
        user.setPreferredLanguage(dto.getPreferredLanguage());
        user.setLocation(dto.getLocation());
        user.setInstitution(dto.getInstitution());
        user.setDegree(dto.getDegree());
        user.setGraduationYear(dto.getGraduationYear());
        user.setSkills(dto.getSkills());

        return user;
    }
}

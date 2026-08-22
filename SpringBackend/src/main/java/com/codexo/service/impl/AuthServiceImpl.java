package com.codexo.service.impl;

import com.codexo.dto.*;
import com.codexo.entity.User;
import com.codexo.enums.Role;
import com.codexo.exception.InvalidCredentialsException;
import com.codexo.exception.ResourceAlreadyExistsException;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.UserRepository;
import com.codexo.security.JwtUtil;
import com.codexo.service.AuthService;
import com.codexo.service.JoiningEmailService;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;
import java.util.Random;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final JavaMailSender mailSender;
    private final JoiningEmailService joiningEmailService;

    private static final int MAX_OTP_ATTEMPTS = 5;
    private final ConcurrentHashMap<String, Integer> failedOtpAttempts = new ConcurrentHashMap<>();

    @Value("${google.client.id:YOUR_GOOGLE_CLIENT_ID}")
    private String googleClientId;

    public AuthServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil, JavaMailSender mailSender, JoiningEmailService joiningEmailService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.mailSender = mailSender;
        this.joiningEmailService = joiningEmailService;
    }

    @Override
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResourceAlreadyExistsException("Email already exists");
        }

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new ResourceAlreadyExistsException("Username already exists");
        }

        User user = new User();
        user.setFullName(request.getFullName());
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        
        user.setRole(Role.USER);
        user.setActive(true);
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());

        User savedUser = userRepository.save(user);
        
        joiningEmailService.sendWelcomeKit(savedUser.getEmail(), savedUser.getFullName());
        
        Long version = savedUser.getTokenVersion() != null ? savedUser.getTokenVersion() : 0L;
        String token = jwtUtil.generateToken(savedUser.getEmail(), version);

        return new AuthResponse(token, mapToDto(savedUser));
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        if (!user.isActive()) {
            throw new InvalidCredentialsException("Your account is inactive");
        }

        Long version = user.getTokenVersion() != null ? user.getTokenVersion() : 0L;
        String token = jwtUtil.generateToken(user.getEmail(), version);

        return new AuthResponse(token, mapToDto(user));
    }

    @Override
    public AuthResponse googleLogin(GoogleLoginRequest request) {
        try {
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), new GsonFactory())
                    .setAudience(Collections.singletonList(googleClientId))
                    .build();

            GoogleIdToken idToken = verifier.verify(request.getIdToken());
            if (idToken == null) {
                throw new InvalidCredentialsException("Invalid Google ID token");
            }

            GoogleIdToken.Payload payload = idToken.getPayload();
            String email = payload.getEmail();
            String name = (String) payload.get("name");
            String googleSub = payload.getSubject();

            boolean isNewUser = !userRepository.existsByEmail(email);

            User user = userRepository.findByEmail(email).orElseGet(() -> {
                User newUser = new User();
                newUser.setEmail(email);
                newUser.setFullName(name != null ? name : "Google User");
                
                String baseUsername = email.split("@")[0];
                String uniqueUsername = baseUsername;
                int suffix = 1;
                while (userRepository.existsByUsername(uniqueUsername)) {
                    uniqueUsername = baseUsername + suffix++;
                }

                newUser.setUsername(uniqueUsername);
                newUser.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
                newUser.setRole(Role.USER);
                newUser.setGoogleId(googleSub);
                newUser.setActive(true);
                newUser.setCreatedAt(LocalDateTime.now());
                newUser.setUpdatedAt(LocalDateTime.now());
                return userRepository.save(newUser);
            });

            if (!user.isActive()) {
                throw new InvalidCredentialsException("Your account is inactive");
            }

            if (isNewUser) {
                joiningEmailService.sendWelcomeKit(user.getEmail(), user.getFullName());
            }

            Long version = user.getTokenVersion() != null ? user.getTokenVersion() : 0L;
            String token = jwtUtil.generateToken(user.getEmail(), version);
            
            return new AuthResponse(token, mapToDto(user));

        } catch (Exception e) {
            throw new InvalidCredentialsException("Failed to authenticate with Google: " + e.getMessage());
        }
    }

    @Override
    public void sendForgotPasswordOtp(String email) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            log.info("Password reset requested for non-existent email: {}", email);
            return;
        }

        User user = userOpt.get();
        String otp = String.format("%06d", new Random().nextInt(900000) + 100000);
        user.setResetOtp(otp);
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        failedOtpAttempts.remove(email.toLowerCase());

        try {
            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setTo(email);
            mailMessage.setSubject("CodeXO Password Reset OTP");
            mailMessage.setText("Your Password Reset OTP is: " + otp + "\n\nThis OTP is valid for 10 minutes.");
            mailSender.send(mailMessage);
        } catch (Exception e) {
            log.error("Failed to send password reset email to {}", email, e);
        }
    }

    @Override
    public void resetPassword(ResetPasswordRequest request) {
        String emailKey = request.getEmail().toLowerCase();
        int attempts = failedOtpAttempts.getOrDefault(emailKey, 0);
        if (attempts >= MAX_OTP_ATTEMPTS) {
            throw new InvalidCredentialsException("Too many failed attempts. Please request a new OTP.");
        }

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid OTP Code or email"));

        if (user.getResetOtp() == null || !user.getResetOtp().equals(request.getOtp())) {
            failedOtpAttempts.put(emailKey, attempts + 1);
            throw new InvalidCredentialsException("Invalid OTP Code");
        }

        if (user.getOtpExpiry() == null || user.getOtpExpiry().isBefore(LocalDateTime.now())) {
            throw new InvalidCredentialsException("OTP has expired. Please request a new one.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetOtp(null);
        user.setOtpExpiry(null);
        user.setTokenVersion(user.getTokenVersion() != null ? user.getTokenVersion() + 1L : 1L);
        
        userRepository.save(user);
        failedOtpAttempts.remove(emailKey);
    }

    private UserDto mapToDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setRole(user.getRole());
        dto.setActive(user.isActive());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setUpdatedAt(user.getUpdatedAt());
        return dto;
    }
}

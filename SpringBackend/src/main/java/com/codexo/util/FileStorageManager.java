package com.codexo.util;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.nio.file.attribute.FileTime;
import java.nio.file.attribute.PosixFilePermission;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@Component
public class FileStorageManager {

    private static final Logger log = LoggerFactory.getLogger(FileStorageManager.class);

    private static final boolean IS_POSIX = 
            FileSystems.getDefault().supportedFileAttributeViews().contains("posix");

    private static final Set<PosixFilePermission> DIRECTORY_PERMISSIONS =
            EnumSet.of(
                    PosixFilePermission.OWNER_READ,
                    PosixFilePermission.OWNER_WRITE,
                    PosixFilePermission.OWNER_EXECUTE,
                    PosixFilePermission.GROUP_READ,
                    PosixFilePermission.GROUP_WRITE,
                    PosixFilePermission.GROUP_EXECUTE,
                    PosixFilePermission.OTHERS_READ,
                    PosixFilePermission.OTHERS_WRITE,
                    PosixFilePermission.OTHERS_EXECUTE
            );

    private static final Set<PosixFilePermission> FILE_PERMISSIONS =
            EnumSet.of(
                    PosixFilePermission.OWNER_READ,
                    PosixFilePermission.OWNER_WRITE,
                    PosixFilePermission.GROUP_READ,
                    PosixFilePermission.GROUP_WRITE,
                    PosixFilePermission.OTHERS_READ,
                    PosixFilePermission.OTHERS_WRITE
            );

    private final Path rootLocation;

    public FileStorageManager(@Value("${codexo.sandbox.root:../codexo_submissions}") String sandboxRoot) {
        Path configuredPath = Paths.get(sandboxRoot).toAbsolutePath().normalize();
        
        // If '../codexo_submissions' was passed but we ran from root instead of SpringBackend/
        if (!Files.exists(configuredPath.getParent()) && Paths.get("codexo_submissions").toFile().exists()) {
            this.rootLocation = Paths.get("codexo_submissions").toAbsolutePath().normalize();
        } else {
            this.rootLocation = configuredPath;
        }
        
        log.info("Initialized FileStorageManager with root path: {}", this.rootLocation);
        initializeStorage();
    }

    private void initializeStorage() {
        try {
            Files.createDirectories(rootLocation);

            if (!Files.isDirectory(rootLocation)) {
                throw new IllegalStateException("Sandbox root is not a directory: " + rootLocation);
            }

            if (!Files.isWritable(rootLocation)) {
                throw new IllegalStateException("Sandbox root is not writable: " + rootLocation);
            }

            applyDirectoryPermissions(rootLocation);
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Could not initialize storage folder for compilation sandbox: " + rootLocation,
                    exception
            );
        }
    }

    public Path createTempFile(String code, String language, String input) throws IOException {
        String submissionId = UUID.randomUUID().toString();
        Path submissionDirectory = rootLocation.resolve(submissionId).normalize();

        validateSandboxPath(submissionDirectory);
        Files.createDirectory(submissionDirectory);
        applyDirectoryPermissions(submissionDirectory);

        Path inputPath = submissionDirectory.resolve(".input.txt").normalize();
        validateSandboxPath(inputPath);
        Files.writeString(
                inputPath,
                input != null ? input : "",
                StandardOpenOption.CREATE,
                StandardOpenOption.TRUNCATE_EXISTING,
                StandardOpenOption.WRITE
        );
        applyFilePermissions(inputPath);

        String fileName = getFileName(language);
        Path sourceFilePath = submissionDirectory.resolve(fileName).normalize();
        validateSandboxPath(sourceFilePath);
        Files.writeString(
                sourceFilePath,
                code != null ? code : "",
                StandardOpenOption.CREATE,
                StandardOpenOption.TRUNCATE_EXISTING,
                StandardOpenOption.WRITE
        );
        applyFilePermissions(sourceFilePath);

        return sourceFilePath;
    }

    public void cleanupFile(Path filePath) {
        if (filePath == null) return;

        Path normalizedFilePath = filePath.toAbsolutePath().normalize();
        if (!normalizedFilePath.startsWith(rootLocation)) {
            log.warn("Refusing sandbox cleanup outside root: {}", normalizedFilePath);
            return;
        }

        Path submissionDirectory = normalizedFilePath.getParent();
        if (submissionDirectory == null
                || submissionDirectory.equals(rootLocation)
                || !submissionDirectory.startsWith(rootLocation)) {
            return;
        }

        deleteDirectoryRecursively(submissionDirectory);
    }

    @Scheduled(fixedRate = 3600000, initialDelay = 60000)
    public void cleanupOrphanedSubmissions() {
        if (!Files.exists(rootLocation)) return;

        Instant threshold = Instant.now().minus(30, ChronoUnit.MINUTES);
        try (Stream<Path> stream = Files.list(rootLocation)) {
            stream.filter(Files::isDirectory).forEach(dir -> {
                try {
                    BasicFileAttributes attrs = Files.readAttributes(dir, BasicFileAttributes.class);
                    FileTime lastModified = attrs.lastModifiedTime();
                    if (lastModified.toInstant().isBefore(threshold)) {
                        log.info("Cleaning up orphaned sandbox folder: {}", dir);
                        deleteDirectoryRecursively(dir);
                    }
                } catch (Exception e) {
                    log.warn("Could not check/cleanup orphan directory {}: {}", dir, e.getMessage());
                }
            });
        } catch (IOException e) {
            log.error("Failed to list sandbox directories during scheduled cleanup", e);
        }
    }

    private void deleteDirectoryRecursively(Path dir) {
        try {
            if (!Files.exists(dir)) return;
            try (Stream<Path> walk = Files.walk(dir)) {
                walk.sorted(Comparator.reverseOrder())
                        .forEach(path -> {
                            try {
                                Files.deleteIfExists(path);
                            } catch (IOException exception) {
                                log.warn("Failed to delete sandbox path: {} -> {}", path, exception.getMessage());
                            }
                        });
            }
        } catch (IOException exception) {
            log.warn("Failed to purge sandbox directory: {} -> {}", dir, exception.getMessage());
        }
    }

    private void applyDirectoryPermissions(Path directory) throws IOException {
        if (IS_POSIX) {
            try {
                Files.setPosixFilePermissions(directory, DIRECTORY_PERMISSIONS);
            } catch (UnsupportedOperationException ignored) {}
        }
    }

    private void applyFilePermissions(Path file) throws IOException {
        if (IS_POSIX) {
            try {
                Files.setPosixFilePermissions(file, FILE_PERMISSIONS);
            } catch (UnsupportedOperationException ignored) {}
        }
    }

    private void validateSandboxPath(Path path) {
        Path normalizedPath = path.toAbsolutePath().normalize();
        if (!normalizedPath.startsWith(rootLocation)) {
            throw new SecurityException("Sandbox path escaped storage root: " + normalizedPath);
        }
    }

    private String getFileName(String language) {
        if (language == null) throw new IllegalArgumentException("Language cannot be null.");
        return switch (language.toLowerCase().trim()) {
            case "java" -> "Solution.java";
            case "cpp", "c++" -> "solution.cpp";
            case "python", "py", "python3" -> "solution.py";
            case "javascript", "js", "node", "nodejs" -> "solution.js";
            default -> throw new IllegalArgumentException("Unsupported sandbox language: " + language);
        };
    }
}

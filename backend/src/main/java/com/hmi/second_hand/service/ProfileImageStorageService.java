package com.hmi.second_hand.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProfileImageStorageService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    private final MarketplaceAccessService accessService;

    @Value("${app.upload.dir:uploads}")
    private String uploadDirectory;

    public String store(Long userId, MultipartFile file) {
        accessService.requireUser(userId);

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a profile image");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Profile image must be 5 MB or smaller");
        }

        try {
            byte[] bytes = file.getBytes();
            String extension = detectExtension(bytes);

            Path root = Path.of(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();
            Path directory = root.resolve("profiles")
                    .resolve(String.valueOf(userId))
                    .normalize();

            if (!directory.startsWith(root)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid profile image path");
            }

            Files.createDirectories(directory);

            String fileName = UUID.randomUUID() + extension;
            Path destination = directory.resolve(fileName).normalize();

            if (!destination.startsWith(directory)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid profile image path");
            }

            Files.write(destination, bytes);

            return root.relativize(destination).toString().replace("\\", "/");
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not save the profile image");
        }
    }

    private String detectExtension(byte[] bytes) {
        boolean isJpeg = bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF;

        if (isJpeg) {
            return ".jpg";
        }

        boolean isPng = bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A;

        if (isPng) {
            return ".png";
        }

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only JPG and PNG profile images are supported");
    }
}
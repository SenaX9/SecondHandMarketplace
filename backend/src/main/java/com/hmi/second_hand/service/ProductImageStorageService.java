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
public class ProductImageStorageService {

    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;
    private static final long MAX_VIDEO_FILE_SIZE = 25L * 1024 * 1024;

    private final MarketplaceAccessService accessService;

    @Value("${app.upload.dir:uploads}")
    private String uploadDirectory;

    public String storeProductImage(Long sellerId, MultipartFile file) {
        accessService.requireApprovedSeller(sellerId);

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose an image file");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Image must be 5 MB or smaller");
        }

        try {
            byte[] bytes = file.getBytes();
            String extension = detectImageExtension(bytes);

            Path directory = Path.of(uploadDirectory).toAbsolutePath().normalize();
            Files.createDirectories(directory);

            String fileName = UUID.randomUUID() + extension;
            Path destination = directory.resolve(fileName).normalize();

            if (!destination.startsWith(directory)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid image path");
            }

            Files.write(destination, bytes);
            return fileName;
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not save the image"
            );
        }
    }

    private String detectImageExtension(byte[] bytes) {
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return ".png";
        }

        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }

        if (bytes.length >= 12
                && bytes[0] == 'R'
                && bytes[1] == 'I'
                && bytes[2] == 'F'
                && bytes[3] == 'F'
                && bytes[8] == 'W'
                && bytes[9] == 'E'
                && bytes[10] == 'B'
                && bytes[11] == 'P') {
            return ".webp";
        }

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only JPEG, PNG, and WebP images are supported"
        );
    }
    
    
    public String storeProductVideo(Long sellerId, MultipartFile file) {
        accessService.requireApprovedSeller(sellerId);

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a product video");
        }

        if (file.getSize() > MAX_VIDEO_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE, "Video must be 25 MB or smaller");
        }

        try {
            byte[] bytes = file.getBytes();

            boolean isMp4 = bytes.length >= 12
                    && bytes[4] == 'f'
                    && bytes[5] == 't'
                    && bytes[6] == 'y'
                    && bytes[7] == 'p';

            if (!isMp4) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Only MP4 videos are supported");
            }

            Path directory = Path.of(uploadDirectory).toAbsolutePath().normalize();
            Files.createDirectories(directory);

            String fileName = UUID.randomUUID() + ".mp4";
            Path destination = directory.resolve(fileName).normalize();

            if (!destination.startsWith(directory)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid video path");
            }

            Files.write(destination, bytes);
            return fileName;
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the video");
        }
    }
    
}
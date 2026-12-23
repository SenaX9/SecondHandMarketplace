package com.hmi.second_hand.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PrivateSellerDocumentStorageService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    @Value("${app.seller-document.dir:private-data/seller-documents}")
    private String directoryName;

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose an NRC image");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE, "NRC image must be 5 MB or smaller");
        }

        try {
            byte[] bytes = file.getBytes();
            String extension = detectExtension(bytes);

            Path directory = Path.of(directoryName).toAbsolutePath().normalize();
            Files.createDirectories(directory);

            String fileName = UUID.randomUUID() + extension;
            Path destination = directory.resolve(fileName).normalize();

            if (!destination.startsWith(directory)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid document path");
            }

            Files.write(destination, bytes);
            return fileName;
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the NRC image");
        }
    }

    public StoredDocument load(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "NRC image not found");
        }

        try {
            Path directory = Path.of(directoryName).toAbsolutePath().normalize();
            Path file = directory.resolve(fileName).normalize();

            if (!file.startsWith(directory) || !Files.exists(file)) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "NRC image not found");
            }

            MediaType mediaType = fileName.endsWith(".png")
                    ? MediaType.IMAGE_PNG
                    : fileName.endsWith(".webp")
                            ? MediaType.parseMediaType("image/webp")
                            : MediaType.IMAGE_JPEG;

            return new StoredDocument(Files.readAllBytes(file), mediaType);
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Could not read the NRC image");
        }
    }

    private String detectExtension(byte[] bytes) {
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
                HttpStatus.BAD_REQUEST, "Use a JPEG, PNG, or WebP image");
    }

    public record StoredDocument(byte[] bytes, MediaType mediaType) {
    }
    
    
    public void delete(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return;
        }

        try {
            Path directory = Path.of(directoryName).toAbsolutePath().normalize();
            Path file = directory.resolve(fileName).normalize();

            if (!file.startsWith(directory)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid document path");
            }

            Files.deleteIfExists(file);
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Could not delete the NRIC image");
        }
    }
    
}
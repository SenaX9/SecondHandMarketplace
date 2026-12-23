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
public class PaymentProofStorageService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    @Value("${app.payment-proof.dir:private-data/payment-proofs}")
    private String directoryName;

    public String store(Long orderId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a JPG payment proof");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE, "Payment proof must be 5 MB or smaller");
        }

        try {
            byte[] bytes = file.getBytes();

            boolean isJpeg = bytes.length >= 3
                    && (bytes[0] & 0xFF) == 0xFF
                    && (bytes[1] & 0xFF) == 0xD8
                    && (bytes[2] & 0xFF) == 0xFF;

            if (!isJpeg) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Only JPG or JPEG payment proofs are supported");
            }

            Path baseDirectory = Path.of(directoryName)
                    .toAbsolutePath()
                    .normalize();
            Path orderDirectory = baseDirectory.resolve(String.valueOf(orderId)).normalize();
            Files.createDirectories(orderDirectory);

            if (!orderDirectory.startsWith(baseDirectory)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid payment proof path");
            }

            String fileName = UUID.randomUUID() + ".jpg";
            Path destination = orderDirectory.resolve(fileName).normalize();

            if (!destination.startsWith(orderDirectory)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid payment proof path");
            }

            Files.write(destination, bytes);
            return orderId + "/" + fileName;
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Could not save payment proof");
        }
    }

    public StoredProof load(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Payment proof not found");
        }

        try {
            Path baseDirectory = Path.of(directoryName)
                    .toAbsolutePath()
                    .normalize();
            Path file = baseDirectory.resolve(storageKey).normalize();

            if (!file.startsWith(baseDirectory) || !Files.isRegularFile(file)) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment proof not found");
            }

            return new StoredProof(Files.readAllBytes(file), MediaType.IMAGE_JPEG);
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Could not read payment proof");
        }
    }

    public record StoredProof(byte[] bytes, MediaType mediaType) {
    }
}
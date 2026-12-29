package com.example.bank.web;

import com.example.bank.AccountNotFoundException;
import com.example.bank.InsufficientFundsException;
import com.example.bank.web.dto.ErrorResponse;

import jakarta.persistence.OptimisticLockException;
import jakarta.validation.ConstraintViolationException;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // =====================================================
    // 404 - ACCOUNT NOT FOUND
    // =====================================================

    @ExceptionHandler(AccountNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(
            AccountNotFoundException e) {

        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorResponse(
                        "ACCOUNT_NOT_FOUND",
                        e.getMessage(),
                        "accountNumber"
                ));
    }

    // =====================================================
    // 422 - INSUFFICIENT FUNDS
    // =====================================================

    @ExceptionHandler(InsufficientFundsException.class)
    public ResponseEntity<ErrorResponse> handleFunds(
            InsufficientFundsException e) {

        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                .body(new ErrorResponse(
                        "INSUFFICIENT_FUNDS",
                        e.getMessage(),
                        "amount"
                ));
    }

    // =====================================================
    // 409 - CONCURRENT MODIFICATION
    // =====================================================

    @ExceptionHandler({
            ObjectOptimisticLockingFailureException.class,
            OptimisticLockingFailureException.class,
            OptimisticLockException.class
    })
    public ResponseEntity<ErrorResponse> handleOptimisticLock(
            Exception e) {

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse(
                        "CONCURRENT_MODIFICATION",
                        "The account was modified by another transaction. Please retry.",
                        "version"
                ));
    }

    // =====================================================
    // 409 - DUPLICATE ENTRY / DATABASE CONSTRAINT
    // =====================================================

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDatabaseConstraint(
            DataIntegrityViolationException e) {

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse(
                        "DUPLICATE_ENTRY",
                        "The operation violates a database constraint.",
                        null
                ));
    }

    // =====================================================
    // 400 - VALIDATION ERROR
    // =====================================================

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException e) {

        var fieldError = e.getBindingResult().getFieldError();

        return ResponseEntity.badRequest()
                .body(new ErrorResponse(
                        "VALIDATION_ERROR",
                        fieldError != null
                                ? fieldError.getDefaultMessage()
                                : "Invalid request",
                        fieldError != null
                                ? fieldError.getField()
                                : null
                ));
    }

    // =====================================================
    // 400 - CONSTRAINT VALIDATION
    // =====================================================

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(
            ConstraintViolationException e) {

        var violation = e.getConstraintViolations()
                .stream()
                .findFirst()
                .orElse(null);

        return ResponseEntity.badRequest()
                .body(new ErrorResponse(
                        "VALIDATION_ERROR",
                        violation != null
                                ? violation.getMessage()
                                : "Constraint validation failed",
                        violation != null
                                ? violation.getPropertyPath().toString()
                                : null
                ));
    }

    // =====================================================
    // 400 - INVALID REQUEST PARAMETER
    // =====================================================

    @ExceptionHandler({
            IllegalArgumentException.class,
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class,
            HttpMessageNotReadableException.class
    })
    public ResponseEntity<ErrorResponse> handleBadRequest(
            Exception e) {

        return ResponseEntity.badRequest()
                .body(new ErrorResponse(
                        "INVALID_PARAM",
                        e.getMessage() != null
                                ? e.getMessage()
                                : "Invalid request parameter",
                        null
                ));
    }
}
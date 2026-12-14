package com.learningchinese.dto.user;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record UpdateLevelRequest(@NotNull @Positive Integer levelId) { }

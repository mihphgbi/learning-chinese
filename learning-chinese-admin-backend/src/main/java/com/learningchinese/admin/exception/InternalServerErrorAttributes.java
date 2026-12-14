package com.learningchinese.admin.exception;

import java.util.Map;

import jakarta.servlet.RequestDispatcher;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.error.ErrorAttributeOptions;
import org.springframework.boot.webmvc.error.DefaultErrorAttributes;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.WebRequest;

@Component
class InternalServerErrorAttributes extends DefaultErrorAttributes {

    private static final Logger LOG = LoggerFactory.getLogger(InternalServerErrorAttributes.class);
    private static final String PUBLIC_MESSAGE = "Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau.";

    @Override
    public Map<String, Object> getErrorAttributes(WebRequest request, ErrorAttributeOptions options) {
        Object status = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE, RequestAttributes.SCOPE_REQUEST);
        if (!Integer.valueOf(HttpStatus.INTERNAL_SERVER_ERROR.value()).equals(status)) {
            return super.getErrorAttributes(request, options);
        }

        Object path = request.getAttribute(RequestDispatcher.ERROR_REQUEST_URI, RequestAttributes.SCOPE_REQUEST);
        LOG.atError().setCause(getError(request)).log("HTTP 500 for {}", path);
        return Map.of("message", PUBLIC_MESSAGE);
    }
}

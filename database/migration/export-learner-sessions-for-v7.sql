SELECT stored_session.SESSION_ID,
       stored_session.LAST_ACCESS_TIME,
       stored_session.MAX_INACTIVE_INTERVAL,
       HEX(attribute.ATTRIBUTE_NAME),
       HEX(attribute.ATTRIBUTE_BYTES)
FROM SPRING_SESSION AS stored_session
LEFT JOIN SPRING_SESSION_ATTRIBUTES AS attribute ON attribute.SESSION_PRIMARY_ID = stored_session.PRIMARY_ID
WHERE stored_session.MAX_INACTIVE_INTERVAL < 0
   OR stored_session.EXPIRY_TIME > UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000
ORDER BY stored_session.SESSION_ID;

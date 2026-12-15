# Build stage
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B package -DskipTests

# Runtime stage
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN apk add --no-cache su-exec \
    && addgroup -S appgroup \
    && adduser -S appuser -G appgroup \
    && mkdir -p /data/uploads \
    && chown -R appuser:appgroup /app /data

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "mkdir -p \"${PROFILE_UPLOAD_DIR:-/data/uploads}\" && chown -R appuser:appgroup \"${PROFILE_UPLOAD_DIR:-/data/uploads}\" && exec su-exec appuser java -Djava.security.egd=file:/dev/./urandom -jar /app/app.jar"]

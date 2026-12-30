# =============================================================================
# Hunter — Hunt Your Next Horizon
# Multi-stage Unified Production Dockerfile (React SPA + Spring Boot API)
# Serves the entire full-stack platform from a single container on $PORT (8080)
# =============================================================================

# Stage 1: Build React + TypeScript + Tailwind frontend
FROM node:22-alpine AS frontend-build
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Stage 2: Bundle SPA into Spring Boot JAR and compile
FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /backend
COPY backend/pom.xml ./
RUN mvn -q -B dependency:go-offline
COPY backend/src ./src
COPY --from=frontend-build /frontend/dist ./src/main/resources/static
RUN mvn -q -B package -DskipTests

# Stage 3: Hardened minimal JRE runtime (non-root user)
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S hunter && adduser -S hunter -G hunter
WORKDIR /app
COPY --from=backend-build /backend/target/smart-travel-backend-1.0.0.jar ./hunter.jar
RUN mkdir -p /app/data && chown -R hunter:hunter /app
USER hunter

ENV SPRING_PROFILES_ACTIVE=prod
ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:${PORT}/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "java -XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -jar /app/hunter.jar"]

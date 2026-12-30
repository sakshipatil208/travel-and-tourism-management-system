package com.voyageiq;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class VoyageIqApplication {
    public static void main(String[] args) {
        SpringApplication.run(VoyageIqApplication.class, args);
    }
}

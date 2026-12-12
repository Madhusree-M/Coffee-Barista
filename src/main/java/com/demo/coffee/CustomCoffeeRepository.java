package com.demo.coffee;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CustomCoffeeRepository extends JpaRepository<CustomCoffee, Long> {

    List<CustomCoffee> findAllByOrderByUpdatedAtDesc();

    List<CustomCoffee> findByCoffeeNameContainingIgnoreCaseOrMoodContainingIgnoreCaseOrderByUpdatedAtDesc(
            String coffeeName,
            String mood
    );
}

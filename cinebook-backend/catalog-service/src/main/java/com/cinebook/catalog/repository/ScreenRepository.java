package com.cinebook.catalog.repository;

import com.cinebook.catalog.entity.Screen;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ScreenRepository extends JpaRepository<Screen, UUID> {
    List<Screen> findAllByOrderByNameAsc();
}

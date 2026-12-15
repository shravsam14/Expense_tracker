package com.expensetracker.repository;

import com.expensetracker.entity.FamilyInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FamilyInvitationRepository extends JpaRepository<FamilyInvitation, Long> {

    List<FamilyInvitation> findByFamilyIdAndStatusOrderByCreatedAtDesc(Long familyId, String status);

    List<FamilyInvitation> findByInvitedEmailIgnoreCaseAndStatusOrderByCreatedAtDesc(String email, String status);

    Optional<FamilyInvitation> findByInvitationTokenHash(String tokenHash);

    boolean existsByFamilyIdAndInvitedEmailIgnoreCaseAndStatus(Long familyId, String email, String status);
}

package com.expensetracker.repository;

import com.expensetracker.entity.FamilyMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FamilyMemberRepository extends JpaRepository<FamilyMember, Long> {

    List<FamilyMember> findByUserIdAndInvitationStatusOrderByJoinedAtDesc(Long userId, String invitationStatus);

    List<FamilyMember> findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(Long familyId, String invitationStatus);

    Optional<FamilyMember> findByFamilyIdAndUserIdAndInvitationStatus(Long familyId, Long userId, String invitationStatus);

    Optional<FamilyMember> findByFamilyIdAndUserId(Long familyId, Long userId);

    Optional<FamilyMember> findByIdAndFamilyId(Long id, Long familyId);
}

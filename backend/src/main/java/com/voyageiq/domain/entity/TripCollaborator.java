package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "trip_collaborators")
public class TripCollaborator {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "itinerary_id", nullable = false)
    private Itinerary itinerary;

    @Column(name = "member_name", nullable = false, length = 120)
    private String memberName;

    @Column(name = "member_email", nullable = false, length = 160)
    private String memberEmail;

    @Column(name = "role_label", nullable = false, length = 40)
    private String roleLabel = "MEMBER";

    @Column(name = "share_amount_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal shareAmountUsd = BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean settled = false;

    @Column(name = "invited_at", nullable = false, updatable = false)
    private Instant invitedAt = Instant.now();

    public Long getId() { return id; }
    public Itinerary getItinerary() { return itinerary; }
    public void setItinerary(Itinerary itinerary) { this.itinerary = itinerary; }
    public String getMemberName() { return memberName; }
    public void setMemberName(String memberName) { this.memberName = memberName; }
    public String getMemberEmail() { return memberEmail; }
    public void setMemberEmail(String memberEmail) { this.memberEmail = memberEmail; }
    public String getRoleLabel() { return roleLabel; }
    public void setRoleLabel(String roleLabel) { this.roleLabel = roleLabel; }
    public BigDecimal getShareAmountUsd() { return shareAmountUsd; }
    public void setShareAmountUsd(BigDecimal shareAmountUsd) { this.shareAmountUsd = shareAmountUsd; }
    public boolean isSettled() { return settled; }
    public void setSettled(boolean settled) { this.settled = settled; }
    public Instant getInvitedAt() { return invitedAt; }
}

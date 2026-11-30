package edu.bsu.worgit.domain;

/**
 * Values of notifications.type (spec section 6). AVATAR: the one-time "you can choose your avatar" notice
 * sent at the first login of a student, facilitator or adviser. MEMBERSHIP: a student was removed from an
 * organization by the System Administrator (with the optional reason; decision of 30 Nov).
 */
public enum NotificationType { PEER_CONNECTION, APPLICATION, ACHIEVEMENT, AVATAR, MEMBERSHIP }

package edu.bsu.worgit.domain;

/**
 * The optional reason a System Administrator picks when removing a member (AD-04, your decision of 30 Nov).
 * It is only used in the student's MEMBERSHIP notification; nothing else stores it.
 */
public enum RemovalReason {
    INACTIVE("Inactive"),
    LEFT_UNIVERSITY("Left the university"),
    ASKED_TO_LEAVE("Asked to leave"),
    UNPAID_FEE("Did not pay the fee"),
    OTHER("Other");

    private final String label;

    RemovalReason(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}

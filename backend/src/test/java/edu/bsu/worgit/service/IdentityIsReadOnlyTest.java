package edu.bsu.worgit.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.RecordComponent;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

/**
 * Spec section 8: "Student ID and email are immutable." No request body that edits a profile has a field for
 * them, so no endpoint can change them (they are only ever read from the database).
 */
class IdentityIsReadOnlyTest {

    private static List<String> fields(Class<?> record) {
        List<String> names = new ArrayList<>();
        for (RecordComponent c : record.getRecordComponents()) {
            names.add(c.getName().toLowerCase());
        }
        return names;
    }

    @Test
    void theStudentProfileFormCannotCarryTheStudentIdOrEmail() {
        List<String> names = fields(PeopleViews.ProfileInput.class);
        assertThat(names).containsExactly("displayname", "bio", "interests", "visibleinmatching");
    }

    @Test
    void theStaffProfileFormOnlyChangesTheDisplayName() {
        assertThat(fields(PeopleViews.AdminProfileInput.class)).containsExactly("displayname");
    }

    @Test
    void thePasswordFormHasNoIdentityField() {
        List<String> names = fields(PeopleViews.PasswordChange.class);
        assertThat(names).doesNotContain("userid", "studentid", "email");
    }
}

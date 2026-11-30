package edu.bsu.worgit.web;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import edu.bsu.worgit.domain.AuthenticatedUser;
import edu.bsu.worgit.domain.ImageSlot;
import edu.bsu.worgit.domain.Messages;
import edu.bsu.worgit.domain.OrgInput;
import edu.bsu.worgit.domain.Organization;
import edu.bsu.worgit.domain.Rows;
import edu.bsu.worgit.exception.InvalidInputException;
import edu.bsu.worgit.service.MembershipService;
import edu.bsu.worgit.service.OrgImageService;
import edu.bsu.worgit.service.OrganizationService;
import edu.bsu.worgit.service.Views;

/** AD-02, AD-03, AD-04. What each staff role may do is decided in the services (Permissions). */
@RestController
@RequestMapping("/api/admin")
public class AdminOrganizationController {

    private final OrganizationService organizations;
    private final MembershipService memberships;
    private final OrgImageService images;

    public AdminOrganizationController(OrganizationService organizations, MembershipService memberships,
                                       OrgImageService images) {
        this.organizations = organizations;
        this.memberships = memberships;
        this.images = images;
    }

    @GetMapping("/organizations")
    public List<Views.StaffOrgRow> list(@AuthenticationPrincipal AuthenticatedUser me,
                                        @RequestParam(required = false) String search) {
        return organizations.listForStaff(me, search);
    }

    @PostMapping("/organizations")
    @ResponseStatus(HttpStatus.CREATED)
    public Views.CreatedOrg create(@AuthenticationPrincipal AuthenticatedUser me, @RequestBody OrgInput body) {
        return new Views.CreatedOrg(organizations.create(me, body));
    }

    @GetMapping("/organizations/{orgId}")
    public Organization get(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID orgId) {
        return organizations.getForStaff(me, orgId);
    }

    @PutMapping("/organizations/{orgId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void update(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID orgId,
                       @RequestBody OrgInput body) {
        organizations.update(me, orgId, body);
    }

    /**
     * AD-03 logo or cover photo: multipart/form-data with the picture in the part "file". Returns the new public
     * URL. Checks (type, 2 MB, rights) are in OrgImageService.
     */
    @PostMapping(path = "/organizations/{orgId}/{slot:logo|cover}", consumes = "multipart/form-data")
    public Views.OrgImage uploadImage(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID orgId,
                                      @PathVariable String slot, @RequestParam("file") MultipartFile file) {
        ImageSlot target = ImageSlot.fromPath(slot);
        byte[] content;
        try {
            content = file == null ? new byte[0] : file.getBytes();
        } catch (IOException e) {
            throw new InvalidInputException(Messages.IMAGE_REQUIRED, target.fileStem());
        }
        return images.upload(me, orgId, target, content);
    }

    @GetMapping("/organizations/{orgId}/removal-impact")
    public Rows.RemovalImpact removalImpact(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID orgId) {
        return organizations.removalImpact(me, orgId);
    }

    @DeleteMapping("/organizations/{orgId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID orgId) {
        organizations.remove(me, orgId);
    }

    @GetMapping("/organizations/{orgId}/members")
    public List<Views.MemberView> members(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID orgId,
                                          @RequestParam(required = false) String search) {
        return memberships.members(me, orgId, search);
    }

    @DeleteMapping("/organizations/{orgId}/members/{studentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID orgId,
                             @PathVariable String studentId,
                             @RequestBody(required = false) Views.MemberRemoval body) {
        memberships.removeMember(me, orgId, studentId, body);
    }
}

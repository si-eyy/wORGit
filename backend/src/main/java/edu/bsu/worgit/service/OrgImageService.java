package edu.bsu.worgit.service;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import edu.bsu.worgit.domain.AuthenticatedUser;
import edu.bsu.worgit.domain.Capability;
import edu.bsu.worgit.domain.ImageSlot;
import edu.bsu.worgit.domain.Messages;
import edu.bsu.worgit.domain.Organization;
import edu.bsu.worgit.domain.Permissions;
import edu.bsu.worgit.exception.InvalidInputException;
import edu.bsu.worgit.exception.NotFoundException;
import edu.bsu.worgit.exception.StorageUnavailableException;
import edu.bsu.worgit.repository.OrganizationRepository;

/**
 * AD-03 logo and cover photo upload (spec section 1): through the backend to Supabase Storage, JPEG, PNG or WebP,
 * at most 2 MB; the database keeps only the public URL. Same rights as editing the profile content: the System
 * Administrator for every organization, a Facilitator for their own; Advisers and students are refused.
 * The type is read from the file's first bytes, not from its name or the browser's claim.
 */
@Service
public class OrgImageService {

    public static final long MAX_BYTES = 2L * 1024 * 1024;

    private static final Logger log = LoggerFactory.getLogger(OrgImageService.class);

    private final OrganizationRepository orgs;
    private final ImageStorage storage;

    public OrgImageService(OrganizationRepository orgs, ImageStorage storage) {
        this.orgs = orgs;
        this.storage = storage;
    }

    /** Stores the picture, points the organization at it, then removes the picture it replaced (best effort). */
    public Views.OrgImage upload(AuthenticatedUser actor, UUID orgId, ImageSlot slot, byte[] content) {
        Permissions.requireForOrg(actor, Capability.EDIT_ORGANIZATION_PROFILE, orgId);
        Organization org = orgs.findOrganization(orgId).orElseThrow(NotFoundException::new);
        String field = slot.fileStem();
        if (content == null || content.length == 0) {
            throw new InvalidInputException(Messages.IMAGE_REQUIRED, field);
        }
        if (content.length > MAX_BYTES) {
            throw new InvalidInputException(Messages.IMAGE_TOO_LARGE, field);
        }
        ImageType type = ImageType.detect(content);
        if (type == null) {
            throw new InvalidInputException(Messages.IMAGE_TYPE, field);
        }
        if (!storage.isConfigured()) {
            throw new StorageUnavailableException(Messages.STORAGE_NOT_SET_UP);
        }
        String path = "orgs/" + orgId + "/" + slot.fileStem() + "-" + UUID.randomUUID() + "." + type.extension;
        String url = storage.upload(path, content, type.contentType);
        try {
            orgs.updateImage(orgId, slot, url);
        } catch (RuntimeException e) {
            storage.deleteByUrl(url);   // do not leave an unused file behind
            throw e;
        }
        String previous = slot == ImageSlot.LOGO ? org.logoUrl() : org.coverPhotoUrl();
        if (previous != null && !previous.equals(url)) {
            try {
                storage.deleteByUrl(previous);
            } catch (RuntimeException e) {
                log.warn("Previous {} of {} not deleted", field, orgId, e);
            }
        }
        return new Views.OrgImage(slot.fileStem(), url);
    }

    /** JPEG, PNG and WebP by their signatures. */
    enum ImageType {
        JPEG("jpg", "image/jpeg"),
        PNG("png", "image/png"),
        WEBP("webp", "image/webp");

        final String extension;
        final String contentType;

        ImageType(String extension, String contentType) {
            this.extension = extension;
            this.contentType = contentType;
        }

        static ImageType detect(byte[] b) {
            if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
                return JPEG;
            }
            if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                    && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
                return PNG;
            }
            if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                    && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
                return WEBP;
            }
            return null;
        }
    }
}

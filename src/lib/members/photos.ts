/**
 * Member photos live in the private "member-photos" bucket (rule 8):
 *   <member_id>.jpg        max 600px, for the profile
 *   <member_id>_thumb.jpg  150px, for lists
 * They are only ever shown through short-lived signed URLs.
 */
export const PHOTO_BUCKET = "member-photos";
export const SIGNED_URL_SECONDS = 10 * 60;

export function photoPathFor(memberId: string): string {
  return `${memberId}.jpg`;
}

export function thumbPathOf(photoPath: string): string {
  return photoPath.replace(/(\.[a-z]+)?$/i, "_thumb.jpg");
}

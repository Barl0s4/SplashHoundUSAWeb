/**
 * The inside of the pop-up notice card.
 *
 * Split out of ScheduleNotice so the admin's live preview renders the very same
 * markup the customer sees. If this were duplicated in the admin, the preview
 * would quietly stop matching the real thing the first time either changed.
 *
 * Deliberately presentational: no state, no dismissal, no dates. ScheduleNotice
 * owns all of that; the preview owns none of it.
 */

export type ScheduleNoticeData = {
  eyebrow: string;
  title: string;
  subtitle: string;
  rows: { label: string; time: string }[];
  image: string;
  image_alt: string;
  link_href: string;
  link_label: string;
};

export default function NoticeCardBody({
  notice,
  onLinkClick,
  titleId = "notice-title",
}: {
  notice: ScheduleNoticeData;
  onLinkClick?: () => void;
  titleId?: string;
}) {
  return (
    <>
      {notice.image && (
        <div className="notice-logo-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={notice.image} alt={notice.image_alt} className="notice-logo" />
        </div>
      )}

      {notice.eyebrow && (
        <p className="notice-eyebrow">
          <span aria-hidden="true">🐾</span>
          <span className="notice-eyebrow-text">{notice.eyebrow}</span>
          <span aria-hidden="true">🐾</span>
        </p>
      )}

      <h2 id={titleId} className="notice-title">
        {notice.title}
      </h2>
      {notice.subtitle && <p className="notice-subtitle">{notice.subtitle}</p>}

      {notice.rows.length > 0 && (
        <ul className="notice-days">
          {notice.rows.map((row, i) => (
            <li key={`${row.label}-${i}`} className="notice-day">
              <span className="notice-day-date">{row.label}</span>
              <span className="notice-day-dash" aria-hidden="true">
                —
              </span>
              <span className="notice-day-time">{row.time}</span>
            </li>
          ))}
        </ul>
      )}

      {notice.link_href && notice.link_label && (
        <p className="notice-link-wrap">
          <a className="notice-link" href={notice.link_href} onClick={onLinkClick}>
            {notice.link_label}
          </a>
        </p>
      )}

      <p className="notice-paws" aria-hidden="true">
        🐾 🐾 🐾
      </p>
    </>
  );
}

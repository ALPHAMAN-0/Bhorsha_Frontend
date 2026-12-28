import Link from 'next/link';
import { Icon, type IconName } from './Icon';

/** A row that opens another page: an icon, its name, and what is there now. */
export function GoRow({
  href,
  icon,
  label,
  about,
}: {
  href: string;
  icon: IconName;
  label: string;
  about: string;
}) {
  return (
    <Link href={href} className="go-row">
      <span className="tile">
        <Icon name={icon} />
      </span>
      <span className="doc-text">
        {label}
        <span>{about}</span>
      </span>
      <Icon name="next" />
    </Link>
  );
}

import { Link } from "react-router-dom";
import type { EventSpace } from "../../types";
import { countKinds, useEventMedia } from "../../stores/eventStore";
import { formatDate } from "../../lib/utils";
import { Badge } from "../ui/Badge";

export function EventCard({
  event,
  to,
  badge,
}: {
  event: EventSpace;
  to: string;
  badge?: string;
}) {
  const media = useEventMedia(event.id);
  const { photos, videos, people } = countKinds(media);
  const empty = media.length === 0;

  return (
    <Link
      to={to}
      className="group block overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 transition-all duration-300 hover:border-ink-600 hover:shadow-[0_16px_48px_-20px_rgba(0,0,0,0.7)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-ink-850">
        <img
          src={event.cover}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/15 to-transparent" />
        {badge && (
          <span className="absolute top-3 left-3">
            <Badge className="bg-ink-950/60 backdrop-blur-md">{badge}</Badge>
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-4">
          <h3 className="font-display text-xl font-medium tracking-tight text-cream-50">
            {event.name}
          </h3>
          <p className="mt-1 text-[13px] text-ink-300">
            {formatDate(event.date)}
            <span className="mx-2 text-ink-600">·</span>
            {empty ? (
              "No memories yet"
            ) : (
              <>
                {photos} {photos === 1 ? "photo" : "photos"}
                {videos > 0 && (
                  <>
                    <span className="mx-1.5 text-ink-600">·</span>
                    {videos} {videos === 1 ? "video" : "videos"}
                  </>
                )}
                {people > 0 && (
                  <>
                    <span className="mx-1.5 text-ink-600">·</span>
                    {people} {people === 1 ? "contributor" : "contributors"}
                  </>
                )}
              </>
            )}
          </p>
        </div>
      </div>
    </Link>
  );
}
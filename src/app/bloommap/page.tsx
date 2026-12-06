import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";
import { BloomMap } from "@/components/bloom-map";

export const metadata = { title: "BloomMap" };

export default async function Page() {
  await requireUser();
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  return (
    <PetalPage eyebrow="BloomMap" title="The town, without the driveways." lede="Pins are Town Hall, the library, Memorial Oval, and Riker Hill Art Park. A Google map loads only if a key is configured, and it is centered on Town Hall — never on a resident." image="1477959858617-67f85cf4f1df" alt="An aerial view of a town">
      <BloomMap />
      {key ? (
        <iframe title="Town Hall on Google Maps" className="h-72 w-full rounded-3xl border border-black/10" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps/embed/v1/place?key=${key}&q=Livingston+Town+Hall+357+S+Livingston+Avenue`} />
      ) : (
        <p className="card p-4 text-sm">Google Maps is not connected. Add <span className="font-mono">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</span> when you want the Town Hall embed. The schematic above works without it, and it does not send home addresses anywhere.</p>
      )}
    </PetalPage>
  );
}

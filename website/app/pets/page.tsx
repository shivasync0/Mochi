import { brand } from "../brand";
import Gallery from "./Gallery";
import "./gallery.css";
export const metadata = {
  title: "Meet the pets • " + brand,
  description:
    "Find a companion, explore their personalities and try the animated previews.",
};
export default function Pets() {
  return (
    <section className="gallery">
      <div className="wrap">
        <div className="galleryTitle">
          <h1>
            Meet the <em>pets.</em>
          </h1>
          <p>Choose a pet to rotate, pet and animate. Try a shake with Mochi.</p>
        </div>
        <Gallery />
      </div>
    </section>
  );
}

import { Site } from "./Site";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./style.css";
import { brand } from "./brand";
export const metadata = {
  title: brand + " • Your desktop companion",
  description:
    "Meet six little 3D companions for studying, coding and quiet days at your desk.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Site>{children}</Site>
      </body>
    </html>
  );
}

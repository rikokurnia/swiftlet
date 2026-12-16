import {Facade} from "../../shared/Facade";
import Image from "next/image";
import { Fiber } from "./fiber";
import { Launch } from "./navigation";
import "./closing.css";

export function Closing() {
  return <section className="closing relative">
    <Fiber end/>
    <div className="pavilion absolute">
      <Image alt="" width={1672} height={941} unoptimized src="/Swiftlet/onboarding/pavilion.webp" />
      <Facade/>
    </div>
    <div className="relative">
      <h2>Ready to send?</h2>
      <Launch label="Launch Swiftlet" />
    </div>
  </section>;
}

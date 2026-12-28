"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

gsap.registerPlugin(useGSAP);
export { gsap, useGSAP };
/** Quem pediu menos movimento no aparelho vê tudo parado. */
export const parado = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

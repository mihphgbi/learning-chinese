"use client";

import Button, { type ButtonProps } from "@mui/material/Button";
import Link from "next/link";

export function RouteButton(props: Omit<ButtonProps<typeof Link>, "component"> & { href: string }) {
  return <Button component={Link} {...props} />;
}

import { render, screen } from "@testing-library/react";

import { AboutPage } from "./about";

test("renders the about page with the maker's profile links", () => {
  render(<AboutPage />);

  expect(screen.getByRole("heading", { level: 1, name: "About" })).toBeVisible();
  expect(screen.getByRole("link", { name: "GitHub profile" })).toHaveAttribute(
    "href",
    "https://github.com/CarstVaartjes",
  );
  expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/carstvaartjes",
  );
  expect(screen.getByRole("link", { name: "X" })).toHaveAttribute(
    "href",
    "https://x.com/cvaartjes",
  );
});

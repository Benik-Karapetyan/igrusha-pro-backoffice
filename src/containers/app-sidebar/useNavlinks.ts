import { useMemo } from "react";

import {
  mdiAccountBoxOutline,
  mdiArchiveOutline,
  mdiFileDocumentMinusOutline,
  mdiPackageVariantClosed,
  mdiPackageVariantClosedMinus,
  mdiPackageVariantClosedPlus,
  mdiShapeOutline,
  mdiTagOutline,
} from "@mdi/js";

type NavLinkItem =
  | {
      group: false;
      title: string;
      url: string;
      icon: string;
    }
  | { group: true; title: string; icon: string; children: { title: string; url: string }[] };

export const useNavlinks = () => {
  const navLinks = useMemo(() => {
    const allNavLinks: NavLinkItem[] = [
      {
        group: false,
        title: "Users",
        url: "/users",
        icon: mdiAccountBoxOutline,
      },
      {
        group: false,
        title: "Categories",
        url: "/categories",
        icon: mdiShapeOutline,
      },
      {
        group: false,
        title: "Brands",
        url: "/brands",
        icon: mdiTagOutline,
      },
      {
        group: false,
        title: "Products",
        url: "/products",
        icon: mdiArchiveOutline,
      },
      {
        group: false,
        title: "Utilized Products",
        url: "/utilized-products",
        icon: mdiPackageVariantClosedMinus,
      },
      {
        group: false,
        title: "Orders",
        url: "/orders",
        icon: mdiPackageVariantClosed,
      },
      {
        group: false,
        title: "Expenses",
        url: "/expenses",
        icon: mdiFileDocumentMinusOutline,
      },
      {
        group: false,
        title: "Procurement Products",
        url: "/procurement-products",
        icon: mdiPackageVariantClosedPlus,
      },
    ];

    return allNavLinks;
  }, []);

  return {
    navLinks,
  };
};

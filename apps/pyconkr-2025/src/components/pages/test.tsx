import { Button, Stack } from "@mui/material";
import { type FC, type ReactNode, useState } from "react";

import { ComponentTestPage } from "@apps/pyconkr-2025/debug/page/component_test";
import { MapTestPage } from "@apps/pyconkr-2025/debug/page/map_test";
import { MdiTestPage } from "@apps/pyconkr-2025/debug/page/mdi_test";
import { ShopTestPage } from "@apps/pyconkr-2025/debug/page/shop_test";

const LOCAL_STORAGE_KEY = "selectedTab";
type SelectedTabType = "shop" | "mdi" | "map" | "component";

const getTabFromLocalStorage = (): SelectedTabType => (localStorage.getItem(LOCAL_STORAGE_KEY) as SelectedTabType) || "shop";

const setTabToLocalStorage = (tab: SelectedTabType) => {
  localStorage.setItem(LOCAL_STORAGE_KEY, tab);
  return tab;
};

const TabList: { [key in SelectedTabType]: ReactNode } = {
  shop: <ShopTestPage />,
  mdi: <MdiTestPage />,
  map: <MapTestPage />,
  component: <ComponentTestPage />,
};

export const Test: FC = () => {
  const [selectedTab, setSelectedTab] = useState<SelectedTabType>(getTabFromLocalStorage());
  const selectTab = (tab: SelectedTabType) => setSelectedTab(setTabToLocalStorage(tab));
  const TabButton: FC<{ tab: SelectedTabType }> = ({ tab }) => (
    <Button variant={selectedTab === tab ? "contained" : "outlined"} onClick={() => selectTab(tab)}>
      {tab} Test
    </Button>
  );

  return (
    <Stack sx={{ width: "100%", height: "100%", minHeight: "100%", flexGrow: 1, py: 2 }} spacing={2}>
      <Stack direction="row" spacing={2} sx={{ width: "100%", justifyContent: "center" }}>
        {Object.keys(TabList).map((tab) => (
          <TabButton key={tab} tab={tab as SelectedTabType} />
        ))}
      </Stack>
      {TabList[selectedTab]}
    </Stack>
  );
};

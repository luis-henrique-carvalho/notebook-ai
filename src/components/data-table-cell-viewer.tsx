"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import type { DashboardTableRow } from "@/components/data-table-schema";
import { ViewerTrafficPreview } from "@/components/data-table-viewer-preview";
import { Button } from "@/components/ui/button";
import type { ChartConfig } from "@/components/ui/chart";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";

const rawChartData = [
  { monthKey: "January", desktop: 186, mobile: 80 },
  { monthKey: "February", desktop: 305, mobile: 200 },
  { monthKey: "March", desktop: 237, mobile: 120 },
  { monthKey: "April", desktop: 73, mobile: 190 },
  { monthKey: "May", desktop: 209, mobile: 130 },
  { monthKey: "June", desktop: 214, mobile: 140 },
] as const;

const TYPE_VALUES = [
  "Table of Contents",
  "Executive Summary",
  "Technical Approach",
  "Design",
  "Capabilities",
  "Focus Documents",
  "Narrative",
  "Cover Page",
] as const;

const STATUS_VALUES = ["Done", "In Progress", "Not Started"] as const;

export function TableCellViewer({ item }: { item: DashboardTableRow }) {
  const tTable = useTranslations("Dashboard.table");
  const tChart = useTranslations("Dashboard.chart");
  const isMobile = useIsMobile();

  const chartConfig = React.useMemo<ChartConfig>(
    () => ({
      desktop: {
        label: tChart("series.desktop"),
        color: "var(--primary)",
      },
      mobile: {
        label: tChart("series.mobile"),
        color: "var(--primary)",
      },
    }),
    [tChart],
  );

  const chartData = React.useMemo(
    () =>
      rawChartData.map((entry) => ({
        month: tTable(`viewer.months.${entry.monthKey}`),
        desktop: entry.desktop,
        mobile: entry.mobile,
      })),
    [tTable],
  );

  const typeItems = React.useMemo(
    () =>
      TYPE_VALUES.map((value) => ({
        value,
        label: tTable.has(`types.${value}`) ? tTable(`types.${value}`) : value,
      })),
    [tTable],
  );

  const statusItems = React.useMemo(
    () =>
      STATUS_VALUES.map((value) => ({
        value,
        label: tTable.has(`statuses.${value}`)
          ? tTable(`statuses.${value}`)
          : value,
      })),
    [tTable],
  );

  return (
    <Drawer swipeDirection={isMobile ? "down" : "right"}>
      <DrawerTrigger
        render={
          <Button
            variant="link"
            className="w-fit px-0 text-left text-foreground"
          />
        }
      >
        {item.header}
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle>{item.header}</DrawerTitle>
          <DrawerDescription>{tTable("viewer.description")}</DrawerDescription>
        </DrawerHeader>
        {/* shadcn-ignore: scroll */}
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          {!isMobile && (
            <ViewerTrafficPreview
              chartConfig={chartConfig}
              chartData={chartData}
              trendSummary={tTable("viewer.trendSummary")}
              trendDetails={tTable("viewer.trendDetails")}
            />
          )}
          <form className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <Label htmlFor="header">{tTable("columns.header")}</Label>
              <Input id="header" defaultValue={item.header} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-3">
                <Label htmlFor="type">{tTable("columns.type")}</Label>
                <Select defaultValue={item.type} items={typeItems}>
                  <SelectTrigger id="type" className="w-full">
                    <SelectValue
                      placeholder={tTable("viewer.typePlaceholder")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {typeItems.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-3">
                <Label htmlFor="status">{tTable("columns.status")}</Label>
                <Select defaultValue={item.status} items={statusItems}>
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue
                      placeholder={tTable("viewer.statusPlaceholder")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {statusItems.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-3">
                <Label htmlFor="target">{tTable("columns.target")}</Label>
                <Input id="target" defaultValue={item.target} />
              </div>
              <div className="flex flex-col gap-3">
                <Label htmlFor="limit">{tTable("columns.limit")}</Label>
                <Input id="limit" defaultValue={item.limit} />
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <Label htmlFor="reviewer">{tTable("columns.reviewer")}</Label>
              <Select
                defaultValue={item.reviewer}
                items={[
                  { label: "Eddie Lake", value: "Eddie Lake" },
                  { label: "Jamik Tashpulatov", value: "Jamik Tashpulatov" },
                  { label: "Emily Whalen", value: "Emily Whalen" },
                ]}
              >
                <SelectTrigger id="reviewer" className="w-full">
                  <SelectValue
                    placeholder={tTable("viewer.reviewerPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Eddie Lake">Eddie Lake</SelectItem>
                    <SelectItem value="Jamik Tashpulatov">
                      Jamik Tashpulatov
                    </SelectItem>
                    <SelectItem value="Emily Whalen">Emily Whalen</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </form>
        </div>
        <DrawerFooter>
          <Button>{tTable("viewer.submit")}</Button>
          <DrawerClose render={<Button variant="outline" />}>
            {tTable("viewer.done")}
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

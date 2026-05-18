import { Metadata } from "next";
import { ScheduleView } from "@/components/schedule/ScheduleView";

export const metadata: Metadata = {
  title: "Schedule - UnTelevised Live",
  description: "View the broadcasting schedule for UnTelevised Live — see what's on now, up next, and coming this week.",
};

const SchedulePage = () => <ScheduleView />;

export default SchedulePage;

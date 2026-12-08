import React from 'react';
import { useApp } from '../../../context/AppContext';
import { MasterScheduleCalendar } from '../../common/MasterScheduleCalendar';

export const MonthlyCalendarCard: React.FC = () => {
  const { openReviewSchedule } = useApp();

  return (
    <div className="dashboard-region-calendar">
      <MasterScheduleCalendar
        initialViewMode="month"
        compactDashboard={true}
        allowEdit={true}
        onOpenPlanner={openReviewSchedule}
      />
    </div>
  );
};

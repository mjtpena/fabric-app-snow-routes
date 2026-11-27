import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  appId: 'snow-routes',
  title: 'Snow Routes — School-Bus Run Mode',
  scenes: [
    {
      id: 'step-1',
      say: ['At five in the morning after a snowfall, rural districts decide whether school buses can hold the hills.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await page.getByTestId('contour-map').waitFor();
      },
    },
    {
      id: 'step-2',
      say: ['Snow Routes interpolates every stop’s elevation into a printed survey contour map with a snowline tint.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-3',
      say: ['Each bus route is stitched across the contours: solid where serviceable, dashed ice-blue where the grade exceeds traction.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-4',
      say: ['Turn the surface dial from Packed to Ice and watch every steep hill turn dashed live.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByTestId('surface-dial').getByRole('radio', { name: 'Ice' }));
      },
    },
    {
      id: 'step-5',
      say: ['Switch back to Packed snow to see the snow-route bypass threads and grey skipped-stop pins.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByTestId('surface-dial').getByRole('radio', { name: 'Packed' }));
      },
    },
    {
      id: 'step-6',
      say: ['Switch to the Riders lens to highlight routes with stranded students.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Riders/ }));
      },
    },
    {
      id: 'step-7',
      say: ['Click a route in the Today panel to focus its contour thread and see skipped stops and run time.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('button', { name: /R-04 model recommends cancel/ }));
      },
    },
    {
      id: 'step-8',
      say: ['Toggle to the List view to verify the same skipped-stop and delay counts in a table.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radio', { name: 'List' }));
        await h.click(page.getByRole('radio', { name: 'Map' }));
      },
    },
    {
      id: 'step-9',
      say: ['Open the Chalk board where the superintendent records the official run-mode call.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('link', { name: 'Chalk board' }));
        await page.getByRole('heading', { name: 'Chalk board' }).waitFor();
      },
    },
    {
      id: 'step-10',
      say: ['Calling Normal on a snow-route without a forty-character reason is refused.'],
      run: async (h) => {
        const page = h.page;
        await h.fill(page.getByLabel(/Reason/), 'Roads look fine');
        await h.click(page.getByRole('button', { name: 'Record decision' }));
      },
    },
    {
      id: 'step-11',
      say: ['With a full forty-character justification, the superintendent’s call is recorded for the morning notice.'],
      run: async (h) => {
        const page = h.page;
        await page
          .getByLabel(/Reason/)
          .fill('County salt truck sanded Cedar Ridge Hill at 04:50; supervisor test drive confirmed full traction.');
        await h.click(page.getByRole('button', { name: 'Record decision' }));
      },
    },
    {
      id: 'step-12',
      say: ['Open Parent notice for the printable 05:30 bulletin listing every affected route and skipped stop.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('link', { name: 'Parent notice' }));
        await page.getByRole('heading', { name: 'Parent notice' }).waitFor();
      },
    },
    {
      id: 'step-13',
      say: ['Snow Routes turns a 05:00 guesswork phone call into repeatable, documented hill arithmetic.'],
      run: async (h) => {
      },
    },
  ],
};

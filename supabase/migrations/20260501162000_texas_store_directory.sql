update public.stores
set
  name = 'Piney Woods Fresh Market',
  slug = 'piney-woods-fresh-market',
  category = 'grocery',
  pickup_address = '3820 State Hwy 64 W, Tyler, TX 75704',
  city = 'Tyler',
  state = 'TX',
  postal_code = '75704',
  latitude = 32.351300,
  longitude = -95.347700,
  service_notes = 'Best for same-day grocery runs across Tyler and surrounding Northeast Texas neighborhoods.',
  is_featured = true,
  is_active = true
where id = '7c74e4db-c7dd-49df-9307-3f53f5784d01';

update public.stores
set
  name = 'East Texas Family Pharmacy',
  slug = 'east-texas-family-pharmacy',
  category = 'pharmacy',
  pickup_address = '3081 N Eastman Rd, Longview, TX 75605',
  city = 'Longview',
  state = 'TX',
  postal_code = '75605',
  latitude = 32.549300,
  longitude = -94.739100,
  service_notes = 'Ideal for prescriptions, wellness, and household care runs in Longview and nearby communities.',
  is_featured = true,
  is_active = true
where id = 'f17fc2e2-bf6f-49bf-b23f-c381f3097564';

update public.stores
set
  name = 'Kilgore Quick Stop',
  slug = 'kilgore-quick-stop',
  category = 'convenience',
  pickup_address = '1615 US-259 BUS, Kilgore, TX 75662',
  city = 'Kilgore',
  state = 'TX',
  postal_code = '75662',
  latitude = 32.386400,
  longitude = -94.875100,
  service_notes = 'Great for returns, household basics, and late-night requests between Tyler and Longview.',
  is_featured = false,
  is_active = true
where id = 'df48bb18-594a-4d68-87f8-5d745f8954d2';

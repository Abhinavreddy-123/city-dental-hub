ALTER POLICY "Anyone can submit reviews" ON public.reviews
  WITH CHECK ((length(name) > 0) AND (length(message) > 0) AND (rating >= 1) AND (rating <= 5) AND (approved = false));

ALTER POLICY "Anyone can book an appointment" ON public.appointments
  WITH CHECK ((length(name) > 0) AND (length(phone) >= 7) AND (status = 'pending'));
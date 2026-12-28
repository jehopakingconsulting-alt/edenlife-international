-- DC-03 / EDENLIFE V2: clean-install baseline only.
-- Target: edenlife-global-v2-data, never legacy/production.
-- Apply as one transaction. Existing application tables or auth users cause an abort.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users LIMIT 1) OR EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public'
      AND table_name IN ('profiles', 'donations', 'events', 'event_registrations', 'posts', 'comments', 'projects', 'courses', 'enrollments', 'certificates', 'polls', 'poll_votes', 'gallery', 'contact_messages', 'account_access', 'project_assignments', 'mission_reports')
  ) THEN
    RAISE EXCEPTION 'DC-03 requires an empty, independently verified V2 project';
  END IF;
END;
$$;

CREATE SCHEMA edenlife_private;
REVOKE ALL ON SCHEMA edenlife_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA edenlife_private TO authenticated;

-- User profiles (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  phone TEXT,
  city TEXT,
  country TEXT,
  avatar_url TEXT,
  bio TEXT,
  user_type TEXT NOT NULL DEFAULT 'member' CHECK (user_type IN ('ambassador', 'pastor', 'member', 'collaborator', 'partner')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  badge TEXT NOT NULL DEFAULT 'bronze' CHECK (badge IN ('bronze', 'silver', 'gold', 'elite')),
  qr_code TEXT,
  digital_id TEXT,
  locale TEXT NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr','en','es')),
  requested_user_type TEXT CHECK (requested_user_type IN ('ambassador','pastor','member','collaborator','partner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Donations
CREATE TABLE public.donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'CAD',
  frequency TEXT NOT NULL DEFAULT 'once' CHECK (frequency IN ('once', 'monthly')),
  fund TEXT NOT NULL DEFAULT 'general',
  payment_method TEXT NOT NULL DEFAULT 'stripe',
  payment_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  anonymous BOOLEAN DEFAULT FALSE,
  message TEXT,
  receipt_requested BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Events
CREATE TABLE public.events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  date DATE NOT NULL,
  time TIME,
  location TEXT,
  event_type TEXT NOT NULL DEFAULT 'in_person' CHECK (event_type IN ('online', 'in_person')),
  category TEXT NOT NULL DEFAULT 'conference',
  price DECIMAL(10,2) CHECK (price >= 0),
  max_spots INTEGER CHECK (max_spots > 0),
  spots_taken INTEGER NOT NULL DEFAULT 0 CHECK (spots_taken >= 0),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'past', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Event registrations
CREATE TABLE public.event_registrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- Blog posts
CREATE TABLE public.posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  excerpt TEXT,
  content TEXT,
  image_url TEXT,
  author_id UUID REFERENCES public.profiles(id),
  category TEXT NOT NULL DEFAULT 'news' CHECK (category IN ('news', 'testimonials', 'stories')),
  likes INTEGER NOT NULL DEFAULT 0 CHECK (likes >= 0),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Comments
CREATE TABLE public.comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 2000),
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Projects
CREATE TABLE public.projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  location TEXT,
  beneficiaries INTEGER NOT NULL DEFAULT 0 CHECK (beneficiaries >= 0),
  duration TEXT,
  goal DECIMAL(10,2) CHECK (goal >= 0),
  raised DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (raised >= 0),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Courses (E-Learning)
CREATE TABLE public.courses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  instructor_id UUID REFERENCES public.profiles(id),
  category TEXT NOT NULL DEFAULT 'business',
  level TEXT NOT NULL DEFAULT 'beginner',
  lessons INTEGER NOT NULL DEFAULT 0 CHECK (lessons >= 0),
  hours DECIMAL(4,1) NOT NULL DEFAULT 0 CHECK (hours >= 0),
  rating DECIMAL(2,1) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Course enrollments
CREATE TABLE public.enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(course_id, user_id)
);

-- Certificates
CREATE TABLE public.certificates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  cert_type TEXT NOT NULL DEFAULT 'training' CHECK (cert_type IN ('training', 'ambassador', 'participation', 'achievement')),
  cert_number TEXT UNIQUE NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Polls / Votes
CREATE TABLE public.polls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(options) = 'array'),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.poll_votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  option_index INTEGER NOT NULL CHECK (option_index >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(poll_id, user_id)
);

-- Gallery
CREATE TABLE public.gallery (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  image_url TEXT NOT NULL,
  caption TEXT,
  category TEXT NOT NULL DEFAULT 'events',
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Contact messages
CREATE TABLE public.contact_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Role and scope are trusted records, not signup metadata or editable profile fields.
-- visitor is implicit; the five signed-in roles are persisted.
CREATE TABLE public.account_access (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member','ambassador','coordinator','administrator','executive_management')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.project_assignments (
  user_id UUID NOT NULL REFERENCES public.account_access(user_id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, project_id)
);

CREATE TABLE public.mission_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 10000),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','reviewed','approved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index ownership/foreign keys and scoped report reads.
CREATE INDEX donations_user_idx ON public.donations(user_id);
CREATE INDEX registrations_user_idx ON public.event_registrations(user_id);
CREATE INDEX comments_post_idx ON public.comments(post_id);
CREATE INDEX comments_user_idx ON public.comments(user_id);
CREATE INDEX enrollments_user_idx ON public.enrollments(user_id);
CREATE INDEX certificates_user_idx ON public.certificates(user_id);
CREATE INDEX votes_user_idx ON public.poll_votes(user_id);
CREATE INDEX assignments_project_idx ON public.project_assignments(project_id);
CREATE INDEX reports_scope_idx ON public.mission_reports(project_id, status);
CREATE INDEX reports_author_idx ON public.mission_reports(author_id);

-- Private helper functions do not accept an arbitrary user identity.
CREATE FUNCTION edenlife_private.active_role() RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT a.role FROM public.account_access a
  JOIN public.profiles p ON p.id = a.user_id
  WHERE a.user_id = (SELECT auth.uid()) AND p.status = 'active'
$$;
REVOKE ALL ON FUNCTION edenlife_private.active_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION edenlife_private.active_role() TO authenticated;

CREATE FUNCTION edenlife_private.assigned_project(target_id UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.project_assignments a
    WHERE a.user_id = (SELECT auth.uid()) AND a.project_id = target_id)
    AND edenlife_private.active_role() IS NOT NULL
$$;
REVOKE ALL ON FUNCTION edenlife_private.assigned_project(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION edenlife_private.assigned_project(UUID) TO authenticated;

CREATE FUNCTION edenlife_private.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles(id,email,first_name,last_name,requested_user_type)
    VALUES (NEW.id,NEW.email,
      left(coalesce(NEW.raw_user_meta_data->>'first_name',''),80),
      left(coalesce(NEW.raw_user_meta_data->>'last_name',''),80),
      CASE WHEN NEW.raw_user_meta_data->>'user_type' IN ('ambassador','pastor','member','collaborator','partner')
      THEN NEW.raw_user_meta_data->>'user_type' ELSE NULL END);
  INSERT INTO public.account_access(user_id,role) VALUES (NEW.id,'member');
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION edenlife_private.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION edenlife_private.handle_new_user();

CREATE FUNCTION edenlife_private.touch_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = ''
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
REVOKE ALL ON FUNCTION edenlife_private.touch_updated_at() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION edenlife_private.touch_updated_at();
CREATE TRIGGER reports_touch BEFORE UPDATE ON public.mission_reports
FOR EACH ROW EXECUTE FUNCTION edenlife_private.touch_updated_at();

-- Explicit grants are independent of Supabase's default table privileges.
REVOKE ALL ON TABLE public.profiles, public.donations, public.events, public.event_registrations, public.posts, public.comments, public.projects, public.courses, public.enrollments, public.certificates, public.polls, public.poll_votes, public.gallery, public.contact_messages, public.account_access, public.project_assignments, public.mission_reports FROM PUBLIC, anon, authenticated;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_reports ENABLE ROW LEVEL SECURITY;
-- No grants to client roles for role assignments, payment writes, completion,
-- attendance, certificate issuance, moderation, publication, or contact reads.
GRANT SELECT ON public.profiles, public.account_access, public.project_assignments TO authenticated;
GRANT UPDATE (first_name,last_name,phone,city,country,avatar_url,bio,locale) ON public.profiles TO authenticated;
GRANT SELECT ON public.events, public.projects, public.polls, public.gallery TO anon, authenticated;
GRANT SELECT (id,title,slug,excerpt,content,image_url,category,likes,published,created_at,updated_at) ON public.posts TO anon,authenticated;
GRANT SELECT (id,title,description,image_url,category,level,lessons,hours,rating,published,created_at) ON public.courses TO anon,authenticated;
GRANT SELECT (id,post_id,content,created_at,approved) ON public.comments TO anon,authenticated;
GRANT SELECT ON public.donations,public.event_registrations,public.enrollments,public.certificates,public.poll_votes,public.mission_reports TO authenticated;
GRANT INSERT (event_id,user_id) ON public.event_registrations TO authenticated;
GRANT INSERT (course_id,user_id) ON public.enrollments TO authenticated;
GRANT INSERT (poll_id,user_id,option_index) ON public.poll_votes TO authenticated;
GRANT INSERT (post_id,user_id,content) ON public.comments TO authenticated;
GRANT INSERT (project_id,author_id,title,body), UPDATE (title,body) ON public.mission_reports TO authenticated;

CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_update_safe ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL)
WITH CHECK (id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL);
CREATE POLICY access_read_self ON public.account_access FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY assignments_read_self ON public.project_assignments FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL);

-- Only explicitly published content is public.
CREATE POLICY events_published ON public.events FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY projects_published ON public.projects FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY polls_published ON public.polls FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY gallery_published ON public.gallery FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY posts_published ON public.posts FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY courses_published ON public.courses FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY projects_assigned ON public.projects FOR SELECT TO authenticated USING (edenlife_private.assigned_project(id));
CREATE POLICY comments_public ON public.comments FOR SELECT TO anon,authenticated
USING (approved AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.published));

CREATE POLICY donations_read_self ON public.donations FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL);
CREATE POLICY event_registrations_read_self ON public.event_registrations FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL);
CREATE POLICY enrollments_read_self ON public.enrollments FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL);
CREATE POLICY certificates_read_self ON public.certificates FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL);
CREATE POLICY poll_votes_read_self ON public.poll_votes FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL);
-- Only free, unlimited-capacity events may use self-registration. Paid and
-- limited-capacity registration requires a future trusted transactional flow.
CREATE POLICY registration_create ON public.event_registrations FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.published
    AND e.status = 'upcoming' AND e.date >= current_date AND e.max_spots IS NULL AND coalesce(e.price,0)=0));
CREATE POLICY enrollment_create ON public.enrollments FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.published));
CREATE POLICY votes_create ON public.poll_votes FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.polls p WHERE p.id = poll_id AND p.published AND p.status = 'active'
    AND (p.ends_at IS NULL OR p.ends_at > now()) AND option_index < jsonb_array_length(p.options)));
CREATE POLICY comments_create ON public.comments FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT edenlife_private.active_role()) IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.published));

-- Scoped missions: even high roles have no unrestricted reads or writes.
-- Only trusted management may change assigned roles, project assignments and report status.
CREATE POLICY reports_read_own ON public.mission_reports FOR SELECT TO authenticated
USING (author_id = (SELECT auth.uid()) AND edenlife_private.assigned_project(project_id));
CREATE POLICY reports_read_operational ON public.mission_reports FOR SELECT TO authenticated
USING ((SELECT edenlife_private.active_role()) IN ('coordinator','administrator')
  AND edenlife_private.assigned_project(project_id) AND status IN ('submitted','reviewed','approved'));
CREATE POLICY reports_read_governance ON public.mission_reports FOR SELECT TO authenticated
USING ((SELECT edenlife_private.active_role()) = 'executive_management'
  AND edenlife_private.assigned_project(project_id) AND status IN ('reviewed','approved'));
CREATE POLICY reports_create ON public.mission_reports FOR INSERT TO authenticated
WITH CHECK ((SELECT edenlife_private.active_role()) = 'ambassador'
  AND author_id = (SELECT auth.uid()) AND edenlife_private.assigned_project(project_id) AND status = 'draft');
CREATE POLICY reports_edit_draft ON public.mission_reports FOR UPDATE TO authenticated
USING ((SELECT edenlife_private.active_role()) = 'ambassador' AND author_id = (SELECT auth.uid())
  AND edenlife_private.assigned_project(project_id) AND status = 'draft')
WITH CHECK ((SELECT edenlife_private.active_role()) = 'ambassador' AND author_id = (SELECT auth.uid())
  AND edenlife_private.assigned_project(project_id) AND status = 'draft');

-- Deliberately no client access to contact_messages. DC-04 must implement a
-- validated, rate-limited trusted server insertion path before enabling contact.
-- No service_role key is needed by the web client. No actual accounts seeded.

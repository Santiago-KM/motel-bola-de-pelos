-- Catálogo PostgreSQL de referencia; ya está incluido en la migración inicial de Supabase.
INSERT INTO habitaciones (nombre,descripcion,servicios,capacidad,tarifa_hora,foto_url) VALUES
('Suite Aurora','Descansa en un espacio cálido con cama king size.',jsonb_build_array('Wi-Fi','Aire acondicionado','TV'),2,180,'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900'),
('Suite Luna','Privacidad y comodidad con tina de hidromasaje.',jsonb_build_array('Jacuzzi','Wi-Fi','TV'),2,250,'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900'),
('Habitación Nube','Un refugio tranquilo para una estancia cómoda.',jsonb_build_array('Wi-Fi','TV'),2,120,'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900'),
('Suite Terracota','Detalles cálidos y un espacio amplio.',jsonb_build_array('Cama king','Wi-Fi','Aire acondicionado'),3,210,'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900'),
('Habitación Jardín','Comodidad para compartir con tu grupo.',jsonb_build_array('Dos camas','Wi-Fi','TV'),4,230,'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900'),
('Suite Cosmos','Una estancia especial con todo lo que necesitas.',jsonb_build_array('Jacuzzi','Cama king','Wi-Fi'),2,300,'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900'),
('Habitación Brisa','Espacio luminoso para grupos pequeños.',jsonb_build_array('Tres camas','Wi-Fi'),6,280,'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900'),
('Suite Horizonte','Nuestra suite más amplia para una estancia en grupo.',jsonb_build_array('Cuatro camas','Wi-Fi','TV'),8,350,'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900');
INSERT INTO promociones(nombre,tipo,porcentaje,requisitos,min_alumnos,vigencia_inicio,vigencia_fin) VALUES
('Estudiantes','estudiante',10,'Credencial vigente verificada por recepción.',1,'2025-01-01','2035-12-31'),
('Docentes','docente',15,'Credencial docente vigente verificada por recepción.',1,'2025-01-01','2035-12-31'),
('Docente y alumnos','grupo_docente_alumnos',25,'Docente validado y al menos un alumno acompañante verificado por recepción.',1,'2025-01-01','2035-12-31');


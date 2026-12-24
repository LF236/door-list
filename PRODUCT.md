# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Organizadores de eventos pequeños y medianos que necesitan publicar eventos y administrar sus registros. Los asistentes acceden al registro y a su entrada mediante un enlace compartido.

## Product Purpose

Door List permite crear y publicar eventos, ofrecer un registro sencillo por enlace y emitir entradas para los asistentes. El producto busca que organizar un evento y registrarse requiera pocos pasos. También se plantea agilizar el check-in de asistentes en la puerta; esta capacidad es una dirección futura, no una función confirmada del producto actual.

## Positioning

Una plataforma ágil para publicar eventos y facilitar el registro de asistentes desde un enlace. La rapidez del check-in en la puerta es una meta de producto prevista.

## Operating Context

Los organizadores configuran eventos, tipos de entrada, aforos y fechas desde un panel privado. Comparten el enlace público de registro con los asistentes. Los asistentes se registran sin iniciar sesión y consultan su entrada personal. El check-in rápido en la puerta forma parte del contexto futuro de uso.

## Capabilities and Constraints

La aplicación web usa Next.js App Router, TypeScript y Supabase. El organizador inicia sesión para crear, editar y eliminar eventos y tipos de entrada, consultar registros confirmados y administrar aforos. El registro público permite inscribirse con nombre y correo mediante un enlace; se admite un correo por evento y el cupo se confirma al registrar. Un registro confirmado genera una entrada accesible mediante un enlace personal y un QR; el envío por correo usa Resend. Las fechas se guardan en UTC y el registro permanece abierto durante el día del evento en UTC−06:00 fijo. La función de check-in en puerta aún está por definir e implementar.

## Brand Commitments

La experiencia debe ser directa y operativa. En el contexto de la puerta, los elementos decorativos no deben estorbar la rapidez de uso.

## Evidence on Hand

El repositorio contiene la aplicación y documentación de configuración y operación en `README.md`. Hay páginas públicas para eventos, registro y entradas, y un panel autenticado para organizadores. La integración de correo documentada usa Resend. No hay testimonios ni métricas de producto documentados; no deben inventarse.

## Product Principles

- Hacer ágil la creación y publicación de eventos pequeños y medianos.
- Mantener sencillo el registro del asistente desde un enlace.
- Priorizar la rapidez operativa durante el check-in en puerta.
- Mantener claras las capacidades disponibles y las previstas.

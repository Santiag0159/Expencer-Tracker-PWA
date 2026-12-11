const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export async function uploadReceipt(archivo){
    if(!CLOUD_NAME || !UPLOAD_PRESET){
        throw new Error("Faltan las variables de entorno de Cloudinary");
    }

    const formData = new FormData();
    formData.append("file", archivo);
    formData.append("upload_present", UPLOAD_PRESET);

    const url = `https:///api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
    const response = await fetch(url, {
        method: "POST",
        body: formData,
    });

    if(!response.ok){
        throw new Error("Error al subir la el combrobante a Cloudinary");
    }
    const data = await response.json();
    return data.secure_url;
}

export async function getReceitoThumbnail(url, ancho = 200){
    if(!url || !url.includes("/upload/")){
        return url;
    }

    return url.replace("/upload/", `/upload/w_${ancho},q_auto,f_auto/`);

}

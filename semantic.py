"""Local multilingual E5 inference. No player data is sent to the model host."""
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Lock

import numpy as np
import requests

BASE = "https://huggingface.co/Xenova/multilingual-e5-small/resolve/761b726dd34fb83930e26aab4e9ac3899aa1fa78/"
FILES = {
    "tokenizer.json": "0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39",
    "onnx/model_quantized.onnx": "f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193",
}
CACHE = Path.home() / ".cache" / "tusgal"
LOCK = Lock()


def artifact(name):
    CACHE.mkdir(parents=True, exist_ok=True)
    final = CACHE / FILES[name]
    if final.is_file():
        return str(final)
    digest = sha256()
    with NamedTemporaryFile(dir=CACHE, delete=False) as f:
        partial = Path(f.name)
        try:
            with requests.get(BASE+name, stream=True, timeout=(10, 60)) as res:
                res.raise_for_status()
                for chunk in res.iter_content(1024*256):
                    digest.update(chunk)
                    f.write(chunk)
            if digest.hexdigest() != FILES[name]:
                raise ValueError("Unexpected model file")
            f.close()
            partial.replace(final)
        finally:
            f.close()
            partial.unlink(missing_ok=True)
    return str(final)


class Encoder:
    def __init__(self):
        from tokenizers import Tokenizer
        import onnxruntime as ort
        self.tokenizer = Tokenizer.from_file(artifact("tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=128)
        self.tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
        opt = ort.SessionOptions()
        opt.intra_op_num_threads = 2
        opt.inter_op_num_threads = 1
        opt.enable_cpu_mem_arena = False
        self.session = ort.InferenceSession(artifact("onnx/model_quantized.onnx"),
                                            opt, providers=["CPUExecutionProvider"])

    def encode(self, texts):
        vectors = []
        with LOCK:
            for i in range(0, len(texts), 6):
                tokens = self.tokenizer.encode_batch(["query: " + t for t in texts[i:i+6]])
                ids = np.array([t.ids for t in tokens], dtype=np.int64)
                mask = np.array([t.attention_mask for t in tokens], dtype=np.int64)
                inputs = dict(input_ids=ids, attention_mask=mask, token_type_ids=np.zeros_like(ids))
                hidden = self.session.run(None, {v.name:inputs[v.name] for v in self.session.get_inputs()})[0]
                mean = (hidden * mask[...,None].astype(np.float32)).sum(1)/mask.sum(1,keepdims=True)
                vectors.append(mean / np.maximum(np.linalg.norm(mean,axis=1,keepdims=True),1e-9))
        return np.concatenate(vectors)


# The neural model selects evidence, the text below keeps interpretations bounded.
REFLECTIONS = {
 "Тэнцвэр":("Эсрэг байр сууринаас эвлэрэх цэг хайх нь чамд ойр байж мэднэ.", "Ямар үед дундыг баримтлалгүй нэг талыг сонгох хэрэгтэй болдог вэ?"),
 "Эрх чөлөө":("Чамд сонголтоо өөрөө хийх боломж үнэ цэнтэй бололтой.", "Чиний шийдвэрийг хүндэлж байгаагаа хүн яаж харуулбал сайхан санагддаг вэ?"),
 "Үнэнч, найдвартай байдал":("Сэтгэл хөдөлгөсөн үгнээс гадна дараа нь найдаж болох эсэхийг чи анзаардаг байж мэднэ.", "Чиний хувьд хүнд итгэж болохыг юу харуулдаг вэ?"),
 "Амар тайван байдал":("Өөрийн хэмнэлээр амьсгаа авах боломж чамд чухал бололтой.", "Ямар орчинд, хэний дэргэд чи хамгийн их тайвширдаг вэ?"),
 "Дотно холбоо":("Сэтгэлээ чөлөөтэй хуваалцах, хэн нэгний хувьд онцгой гэдгээ мэдрэх нь чамд үнэ цэнтэй байж мэднэ.", "Хүнтэй дотносож байгаагаа чи ямар мөчид хамгийн тод мэдэрдэг вэ?"),
 "Шинэ зүйл нээх":("Танил бус зүйлийг өөрөө туршиж мэдэх боломж чамайг татдаг бололтой.", "Хамгийн сүүлд өөрийгөө юугаар гайхшруулсан бэ?"),
 "Өсөж хөгжих":("Шинэ зүйл сурч, урагшилж байгаагаа мэдрэх нь чамд урам өгдөг байж мэднэ.", "Хэн ч анзаараагүй ч өөрөө бахархдаг ямар ахиц гаргав?"),
 "Халамж":("Хэн нэгэн жижигхэн зүйлийг ч анзаарч, сэтгэл гаргах нь чамд хайрын илэрхийлэл байж болох юм.", "Чи өөрөө бусдад өгдөг халамжаасаа алийг нь авахыг хүсдэг вэ?"),
 "Зориг, өөртөө итгэх итгэл":("Эргэлзэж байсан ч алхам хийх чадварыг чи үнэлдэг юм шиг байна.", "Чамд ямар үед өөрийнхөөрөө байх зориг төрдөг вэ?"),
 "Учрыг нь ойлгох":("Тодорхойгүй байдлын цаана юу байгааг мэдэж байж чи санаа амардаг байж мэднэ.", "Ямар үед тайлбар хэрэгтэй, ямар үед зүгээр л сонсох хүн хэрэгтэй болдог вэ?"),
 "Хувийн орон зай":("Хэзээ сэтгэлээ нээхээ өөрөө шийдэх нь чамд чухал байж мэднэ.", "Чамд зай хэрэгтэй үед бусад хүн яавал хамгийн их дэм болдог вэ?"),
 "Догдлол, эрч хүч":("Өдөр тутмын хэмнэлийг өөрчлөх гэнэтийн сайхан мөчүүд чамд урам өгдөг бололтой.", "Ойрд юуг хамгийн их догдлон хүлээж байна вэ?"),
 "Өөрийн гэсэн онцлог":("Өөрийн өнгө төрхөө хадгалж, бусдын ялгааг ч анзаарах нь чамд чухал байж мэднэ.", "Өөрийгөө хамгийн чөлөөтэй илэрхийлсэн мөчөө санаж байна уу?"),
 "Анзаарагдаж, үнэлэгдэх":("Гаргасан хичээл зүтгэлийг чинь хүн анзаарч хэлэхэд чамд их урам өгдөг байж мэднэ.", "Ямар үгийг хэнээс сонсвол чамд хамгийн үнэ цэнтэй санагдах бол?")
}


def compare(rows, encoder):
    """Rank pairs from the player's own value groups by contextual similarity."""
    texts = [r.get("why",r["choice"]) for r in rows]
    titles=list(REFLECTIONS)
    probes=[f"{title}. {REFLECTIONS[title][0]}" for title in titles]
    all_vectors=encoder.encode(texts+probes)
    all_vectors-=all_vectors.mean(0)
    all_vectors/=np.maximum(np.linalg.norm(all_vectors,axis=1,keepdims=True),1e-8)
    vectors=all_vectors[:len(texts)]
    similarities=vectors @ vectors.T
    affinities=vectors @ all_vectors[len(texts):].T
    pairs = []
    for i,r in enumerate(rows):
        if "why" not in r:
            continue
        for j in range(i+1,len(rows)):
            s = rows[j]
            if s["value"].casefold()!=r["value"].casefold() or texts[i]==texts[j]:
                continue
            similarity=float(similarities[i,j])
            agreement=False
            if r["value"] in titles:
                pos=titles.index(r["value"])
                # A repeated word alone is not enough to support a conclusion.
                agreement=(all(pos in affinities[k].argsort()[-3:] for k in (i,j))
                           and any(pos==affinities[k].argmax() for k in (i,j)))
            weight=similarity+0.10*("why" not in s)+0.06*(r["without"]=="Сонголт өөрчлөгдөнө")
            pairs.append((bool(agreement and similarity>0),weight,i,j))
    parts=[]
    seen=set()
    reflect="Сонголтууд чинь өөр өөр ч цаана нь нэг хүсэл байгаа юм шиг санагдаж байна уу?"
    for supported,score,i,j in sorted(pairs,reverse=True):
        a,b=rows[i],rows[j]
        title=a["value"]
        if title in seen:
            continue
        seen.add(title)
        lead,question=REFLECTIONS.get(title,("Энэ утгыг чи өөр өөр нөхцөлд онцолсон байна.",reflect))
        if not supported:
            lead="Энэ хоёр хариултыг чи нэг утгатай холбожээ. Хоёр өөр нөхцөлд яг юу нь чамд адилхан санагдсан бол?"
        if not parts:
            reflect=question
        reason="Төсөөлөл болон өдөр тутмын сонголтын аль алинд энэ сэдэв гарчээ." if "why" not in b else "Хоёр өөр зүйлийг төсөөлөхдөө чи энэ шинжийг онцолжээ."
        if a["without"]=="Сонголт өөрчлөгдөнө":
            reason+=" Эхний жишээнд энэ шинж байгаагүй бол чи өөрөөр сонгох байжээ."
        elif a["without"]=="Хэвээрээ":
            reason+=" Харин эхний жишээнд энэ шинж үгүй байсан ч сонголт чинь хэвээр үлдэх байжээ."
        if not supported:
            reason=f'Эхний сонголтын тухайд «{a["feeling"]}» гэж бичсэн. Нөгөө тохиолдолд ч ийм мэдрэмж төрөх үү?'
        elif a["feeling"]==b.get("feeling"):
            reason+=f' Аль алинд нь «{a["feeling"]}» гэж хариулсан байна.'
        parts.append(dict(title=title,text=f"{lead} {reason}",refs=[i+1,j+1]))
        if len(parts)==3:
            break
    if not parts:
        scores=[(float(similarities[i,j]),i,j) for i in range(20) for j in range(20,len(rows))]
        _,i,j=max(scores)
        parts.append(dict(title="Хоёр сонголтоо харьцуулаарай",
                          text="Давтагдсан утга хангалтгүй байлаа. Загвар энэ хоёр хариултыг хэллэгийн хувьд ойролцоо гэж үзсэн ч шалтгаан нь ижил эсэхийг чи өөрөө тунгаагаарай.",
                          refs=[i+1,j+1]))
    return {"engine":"E5","parts":parts,"reflect":reflect}


